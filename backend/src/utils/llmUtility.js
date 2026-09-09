const axios = require('axios');

// The flagship feature's core prompt. Deliberately instructs the model to ask
// about specific, real details in the code (a design choice, an edge case,
// "what happens if you remove this line") rather than generic questions that
// could apply to any submission — generic questions are answerable by someone
// who only skimmed an AI-generated explanation, which defeats the point.
const buildQuestionPrompt = (files) => {
    const fileBlocks = files
        .map((f) => `### File: ${f.path}\n\`\`\`\n${f.content.slice(0, 4000)}\n\`\`\``)
        .join('\n\n');

    return `You are helping verify that a student genuinely understands code from their own GitHub repository.

Below are source files from their repo. Generate exactly 5 questions that:
- Reference a SPECIFIC line, function, or design decision actually present in the code (not generic questions like "what does this function do").
- Would be hard to answer confidently for someone who did not write or deeply understand this exact code.
- Include at least one "what would happen if you changed X" or edge-case question.

Respond ONLY with a JSON array, no other text, in this exact shape:
[
  { "question": "...", "filePath": "...", "codeSnippet": "the exact relevant lines" }
]

${fileBlocks}`;
};

const callLLM = async (prompt, maxTokens) => {
    const response = await axios.post(
        'https://api.anthropic.com/v1/messages',
        {
            model: process.env.LLM_MODEL || 'claude-sonnet-4-5',
            max_tokens: maxTokens,
            messages: [{ role: 'user', content: prompt }]
        },
        {
            headers: {
                'x-api-key': process.env.LLM_API_KEY,
                'anthropic-version': '2023-06-01',
                'content-type': 'application/json'
            }
        }
    );

    const textBlock = response.data.content.find((b) => b.type === 'text');
    if (!textBlock) throw new Error('LLM did not return a text response');

    // Strip markdown code fences if the model wraps the JSON in them despite instructions.
    return textBlock.text.replace(/```json|```/g, '').trim();
};

const generateVerificationQuestions = async (files) => {
    const prompt = buildQuestionPrompt(files);
    const cleaned = await callLLM(prompt, 2000);
    return JSON.parse(cleaned);
};

// Two-axis scoring: separates "do they understand THIS code" from "do they
// understand the underlying technology/concept it uses". A student can pass
// one and fail the other — that split is more useful to a recruiter than a
// single blended number (e.g. they can explain their Redis call but not why
// Redis is fast, which is a real and common gap worth surfacing separately).
const scoreAnswer = async ({ question, codeSnippet, studentAnswer }) => {
    const prompt = `A student was asked the following question about code from their own repository.

Question: ${question}
Relevant code:
${codeSnippet}

Student's answer: ${studentAnswer}

Score this answer on two separate axes, 0-100 each:
1. codeUnderstandingScore: how well does the answer reflect genuine understanding of THIS SPECIFIC code (not a generic description)?
2. fundamentalsScore: how well does the answer reflect understanding of the underlying technology/concept involved (independent of this specific code)?

Respond ONLY with a JSON object in this exact shape:
{ "codeUnderstandingScore": number, "fundamentalsScore": number, "reasoning": "one sentence" }`;

    const cleaned = await callLLM(prompt, 300);
    return JSON.parse(cleaned);
};

module.exports = { generateVerificationQuestions, scoreAnswer };
