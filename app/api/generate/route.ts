import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

export async function POST(req: NextRequest) {
  try {
    const { department, auditType, riskAreas, orgDescription } = await req.json();

    if (!orgDescription) {
      return NextResponse.json({ error: 'Organization description is required' }, { status: 400 });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'OPENAI_API_KEY is not configured' }, { status: 500 });
    }

    const openai = new OpenAI({
      apiKey,
      baseURL: 'https://api.deepseek.com/v1',
    });

    const prompt = `You are an expert internal audit professional (CPA, CIA, CISA) with deep expertise in internal controls, risk assessment, and audit methodology. Generate a comprehensive internal audit checklist for the following engagement.

ORGANIZATION: ${orgDescription}
DEPARTMENT: ${department}
AUDIT TYPE: ${auditType}
RISK AREAS: ${riskAreas || 'General internal controls and process efficiency'}

Generate a complete internal audit checklist that includes:

## AUDIT SCOPE AND OBJECTIVES
Define the scope and objectives for a ${auditType} covering the ${department} department.

## PRE-AUDIT PLANNING CHECKLIST
- Understand business processes and regulatory requirements
- Perform risk assessment for ${department}
- Define audit objectives and success criteria
- Obtain process documentation and prior audit reports
- Establish audit timeline and resource requirements
- Issue audit notification / engagement letter
- Hold kickoff meeting with process owners

## CONTROL OBJECTIVES (by area)
For each risk area in ${riskAreas}, define control objectives that the audit will test.

## DETAILED AUDIT TESTING CHECKLIST
For each control area, provide:

### [ ] Control Description
- What is the control supposed to do?
- Who is responsible?
- How often is it performed?

### [ ] Evidence to Request
Specific documents, logs, reports, and system screenshots to collect

### [ ] Testing Procedures
Step-by-step testing procedures:
1. Inquiry: Who performs this control?
2. Observation: Watch the control being performed
3. Inspection: Review the documentation
4. Re-performance: Re-perform the control (where applicable)

### [ ] Sampling Methodology
For ${auditType}, appropriate sampling:
- Statistical vs. judgmental sampling
- Sample size (e.g., 25 items for controls operating frequently, 100% for key controls)
- Selection criteria

### [ ] Pass / Fail Criteria
What constitutes a control failure vs. a minor exception vs. a full pass

## FINDINGS DOCUMENTATION
For each finding discovered:
- Control deficiency description
- Risk exposure (what could go wrong)
- Quantitative impact (dollar amount if applicable)
- root cause
- Recommendation (specific, actionable, cost-effective)
- Management response / action plan
- Follow-up date

## SAMPLING GUIDANCE BY AREA
Statistical sampling tables and judgmental sampling guidance for:
- Financial transactions (invoices, payments, journal entries)
- Access logs and privilege reviews
- Policy acknowledgments
- Training completion records
- Contract reviews
- Change management records

## EVIDENCE COLLECTION CHECKLIST
Standard evidence types:
- [ ] Inquiry notes (contemporaneous, signed)
- [ ] Process flowcharts
- [ ] Policy and procedure documents
- [ ] System configuration screenshots
- [ ] Transaction samples (labeled and indexed)
- [ ] Email correspondence
- [ ] Interview notes
- [ ] Observation evidence (photos, dated notes)

## AUDIT REPORT OUTLINE
Standard internal audit report structure:
1. Executive Summary
2. Scope and Objectives
3. Overall Opinion / Assessment
4. Detailed Findings (numbered, prioritized High/Medium/Low)
5. Management Response
6. Appendices (evidence index, sampling details)
7. Distribution list

## FOLLOW-UP AUDIT CHECKLIST
- Verify remediation of prior findings
- Re-test controls that failed
- Update risk assessments

Format this as a practical audit working paper with checkboxes, tables, and numbered procedures. This should be a complete audit program that a trained auditor could execute.`;

    const completion = await openai.chat.completions.create({
      model: 'deepseek-chat',
      messages: [
        {
          role: 'system',
          content: 'You are a senior internal audit professional (CIA, CPA, CISA) with expertise in internal controls, audit methodology, SOX compliance, IT audit, and operational auditing. Generate thorough, practical internal audit checklists with specific testing procedures, sampling guidance, and evidence collection requirements. Use professional audit terminology.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      temperature: 0.6,
      max_tokens: 4000,
    });

    const output = completion.choices[0]?.message?.content || 'No output generated.';

    return NextResponse.json({ output });
  } catch (err: unknown) {
    console.error('Audit checklist generation error:', err);
    const message = err instanceof Error ? err.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
