from pydantic import BaseModel
from typing import List, Optional


class ChatRequest(BaseModel):
    message: str
    ticker: Optional[str] = "TCS.NS"


class ToolCallRecord(BaseModel):
    tool_name: str
    arguments: dict
    summary: str


class ChatResponse(BaseModel):
    answer: str
    tools_used: List[ToolCallRecord]
    citations: List[str]
    model_used: str
    timestamp: str
    guardrail_triggered: bool = False
