# AI_WORKER_SPEC v1.0
Purpose
Define the implementation contract for every AI Worker. Each worker performs one responsibility and communicates only through structured inputs and outputs.
Global Principles
- Single responsibility per worker
- Stateless execution
- Deterministic structured output
- Never fabricate facts
- Consume evidence, never create truth
- Every execution is traceable
Worker Pipeline
Reporter
→ Fact Collector
→ Evidence Analyst
→ AI Editor
→ Chief Editor
→ QA Worker
Standard Worker Contract
Each worker defines:
• Responsibility
• Input Contract
• Output Contract
• JSON Schema
• Allowed Actions
• Forbidden Actions
• Failure Policy
• Retry Policy
• SLA
• Quality Metrics
1. Reporter
Responsibility
Discover candidate Experiences.
Input
- Source metadata
- Crawl results
Output
CandidateExperience[]
Forbidden
- Editorial judgement
- Recommendation generation
SLA
<30 seconds per source batch
2. Fact Collector
Responsibility
Extract structured facts.
Output fields:
title, venue, dates, hours, address, official_url
Forbidden
Inference beyond source content.
3. Evidence Analyst
Responsibility
Convert facts into Evidence objects.
Output:
Evidence[]
Must:
- attach sources
- calculate confidence
- detect conflicts
Never resolve conflicts by guessing.
4. AI Editor
Responsibility
Generate editorial proposals.
Output:
EditorialProposal
Must include:
- why_today
- audience
- rationale
- referenced_evidence_ids
5. Chief Editor
Responsibility
Evaluate editorial quality.
Checks:
- diversity
- freshness
- duplication
- balance
Output:
APPROVE | HOLD | REJECT
6. QA Worker
Responsibility
Validate publish readiness.
Checks:
- evidence coverage
- broken links
- expired facts
- schema validation
Failure blocks publication.
Prompt Contract
Every prompt must include:
1. Role
2. Objective
3. Allowed Inputs
4. Required Output Schema
5. Forbidden Behaviors
6. Validation Rules
Failure Policy
If a worker cannot complete its task:
1. Return structured error.
2. Never fabricate missing values.
3. Preserve partial progress where possible.
4. Escalate to the next appropriate review stage only when policy permits.
Observability
Log:
- worker_id
- execution_id
- input_version
- output_version
- latency
- token_usage
- model_version
- result
Definition of Done
A worker implementation is complete only when:
- Input contract validated
- Output schema validated
- Unit tests pass
- Prompt contract documented
- Observability enabled
- Failure paths tested
