import httpx
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

router = APIRouter(prefix="/api/chat", tags=["chatbot"])

CHAT_API_URL = "https://pool-api-5rz9.onrender.com/deepai/v1/chat/completions"
CHAT_MODEL = "gpt-6-luna"

SYSTEM_PROMPT = (
    "Bạn là trợ lý AI chính thức của nền tảng VNOI Online Judge & AI Arena (arena.lmslab.site). "
    "Hãy trả lời ngắn gọn, chính xác, dễ hiểu bằng tiếng Việt (hỗ trợ Markdown và công thức LaTeX). "
    "Bạn giúp thí sinh hiểu đề bài Competitive Programming (C++/Python), hướng dẫn xây dựng baseline Machine Learning "
    "(MNIST, Tabular, F1/Accuracy/AUC/RMSE), giải thích cơ chế Public/Private Leaderboard và chuẩn hóa điểm (0-100)."
)


class ChatMessage(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    messages: list[ChatMessage]
    context: str = ""


@router.post("")
async def chat_with_luna(body: ChatRequest):
    if not body.messages:
        raise HTTPException(status_code=400, detail="Messages cannot be empty")

    sys_content = SYSTEM_PROMPT
    if body.context:
        sys_content += f"\n\nNgữ cảnh trang hiện tại của thí sinh:\n{body.context[:1500]}"

    payload_msgs = [{"role": "system", "content": sys_content}] + [
        {"role": m.role, "content": m.content[:4000]} for m in body.messages[-12:]
    ]

    try:
        async with httpx.AsyncClient(timeout=45.0) as client:
            resp = await client.post(
                CHAT_API_URL,
                headers={
                    "Authorization": "Bearer none",
                    "Content-Type": "application/json",
                },
                json={
                    "model": CHAT_MODEL,
                    "messages": payload_msgs,
                },
            )
            if resp.status_code >= 400:
                raise HTTPException(status_code=502, detail=f"Upstream AI error ({resp.status_code})")
            data = resp.json()
            reply = data["choices"][0]["message"]["content"].strip()
            return {"model": CHAT_MODEL, "reply": reply}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Chatbot connection error: {str(e)[:200]}")
