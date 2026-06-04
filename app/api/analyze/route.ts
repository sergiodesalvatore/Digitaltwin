import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic();

const PROMPT = `You are an expert spinal surgeon analyzing an AP (anteroposterior) spine X-ray.

Analyze this image and return ONLY a valid JSON object with this exact structure (no markdown, no explanation, just raw JSON):

{
  "vertebrae": [
    {
      "label": "T6",
      "region": "thoracic",
      "centerX": 0.52,
      "centerY": 0.35,
      "width": 0.06,
      "height": 0.04,
      "tiltAngle": -8
    }
  ],
  "cobbAngles": [
    {
      "name": "Main thoracic curve",
      "topVertebra": "T5",
      "bottomVertebra": "T11",
      "angle": 42,
      "direction": "right"
    }
  ],
  "hardware": {
    "present": false,
    "description": ""
  },
  "notes": "Brief clinical description"
}

Coordinate rules:
- centerX: 0.0 = left edge of image, 1.0 = right edge
- centerY: 0.0 = top edge of image, 1.0 = bottom edge
- tiltAngle: degrees; positive = right tilt, negative = left tilt
- width, height: fraction of total image dimensions

Clinical rules:
- List ALL visible vertebrae from top (cervical) to bottom (sacral)
- label format: C1-C7, T1-T12, L1-L5, S1
- region: "cervical" | "thoracic" | "lumbar" | "sacral"
- Measure Cobb angles between the most tilted end vertebrae of each major curve
- If hardware (screws, rods, plates) is present, set hardware.present = true
- Respond ONLY with the JSON object. No other text.`;

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('image') as File;

    if (!file) {
      return NextResponse.json({ error: 'No image provided' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const base64 = Buffer.from(bytes).toString('base64');
    const mediaType = (file.type || 'image/jpeg') as
      | 'image/jpeg'
      | 'image/png'
      | 'image/webp'
      | 'image/gif';

    const message = await client.messages.create({
      model: 'claude-opus-4-8',
      max_tokens: 4096,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: { type: 'base64', media_type: mediaType, data: base64 },
            },
            { type: 'text', text: PROMPT },
          ],
        },
      ],
    });

    const content = message.content[0];
    if (content.type !== 'text') {
      return NextResponse.json({ error: 'Unexpected AI response type' }, { status: 500 });
    }

    // Strip potential markdown code fences
    let jsonText = content.text.trim();
    const match = jsonText.match(/\{[\s\S]*\}/);
    if (match) jsonText = match[0];

    const analysis = JSON.parse(jsonText);

    if (!analysis.vertebrae || analysis.vertebrae.length === 0) {
      return NextResponse.json(
        { error: 'No vertebrae detected. Please use a clearer spine AP X-ray.' },
        { status: 422 }
      );
    }

    return NextResponse.json(analysis);
  } catch (error) {
    console.error('Analysis error:', error);
    return NextResponse.json(
      { error: 'Analysis failed', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
