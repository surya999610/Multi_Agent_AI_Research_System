"""
server.py - exposes the research pipeline to the browser UI.

It runs the same four steps as pipeline.py (search -> read -> write -> critic),
but reports progress after every step so the UI can show it live.
pipeline.py itself is not changed.

Run:   uvicorn server:app --reload
Open:  http://127.0.0.1:8000
"""
import json
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from agents import build_reader_agent, build_search_agent, writer_chain, critic_chain

FRONTEND_DIR = Path(__file__).parent / "frontend"

app = FastAPI(title="Multi-Agent Research")

# Only needed if you open the UI from a different origin than this server.
# For anything public, replace "*" with your real site address.
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


class ResearchRequest(BaseModel):
    topic: str = Field(min_length=3, max_length=200)


def to_text(value) -> str:
    """Agents and chains can return a string, a message object, or a list of content blocks."""
    if value is None:
        return ""
    if isinstance(value, str):
        return value
    content = getattr(value, "content", None)
    if content is not None:
        return to_text(content)
    if isinstance(value, dict):
        return to_text(value.get("text") or value.get("content") or json.dumps(value))
    if isinstance(value, list):
        return "\n".join(to_text(v) for v in value).strip()
    return str(value)


def event(**payload) -> str:
    """One JSON object per line (NDJSON) so the browser can parse the stream line by line."""
    return json.dumps(payload) + "\n"


def stream_pipeline(topic: str):
    stage = "search"
    try:
        # Step 1 - search agent
        yield event(type="stage", stage="search", status="running")
        search_agent = build_search_agent()
        search_result = search_agent.invoke({
            "messages": [("user", f"Find recent, reliable and detailed information about: {topic}")]
        })
        search_results = to_text(search_result["messages"][-1].content)
        yield event(type="stage", stage="search", status="done", output=search_results)

        # Step 2 - reader agent
        stage = "read"
        yield event(type="stage", stage="read", status="running")
        reader_agent = build_reader_agent()
        reader_result = reader_agent.invoke({
            "messages": [("user",
                f"Based on the following search results about '{topic}', "
                f"pick the most relevant URL and scrape it for deeper content.\n\n"
                f"Search Results:\n{search_results[:800]}"
            )]
        })
        scraped_content = to_text(reader_result["messages"][-1].content)
        yield event(type="stage", stage="read", status="done", output=scraped_content)

        # Step 3 - writer
        stage = "write"
        yield event(type="stage", stage="write", status="running")
        research_combined = (
            f"SEARCH RESULTS : \n {search_results} \n\n"
            f"DETAILED SCRAPED CONTENT : \n {scraped_content}"
        )
        report = to_text(writer_chain.invoke({"topic": topic, "research": research_combined}))
        yield event(type="stage", stage="write", status="done", output=report)

        # Step 4 - critic
        stage = "review"
        yield event(type="stage", stage="review", status="running")
        feedback = to_text(critic_chain.invoke({"report": report}))
        yield event(type="stage", stage="review", status="done", output=feedback)

        yield event(type="done")
    except Exception as exc:  # report the failure to the UI instead of dropping the connection
        print(f"[research] {stage} step failed: {exc!r}")
        yield event(type="error", stage=stage, message=f"The {stage} step failed: {exc}")


@app.post("/api/research")
def research(req: ResearchRequest):
    return StreamingResponse(
        stream_pipeline(req.topic.strip()),
        media_type="application/x-ndjson",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


# Serve the UI. Keep this last so it does not shadow /api routes.
app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")