"""
ForgeX AI — Local MCP Server
Exposes reusable tools to Google ADK agents via stdio transport.
Tools: web_search, file_reader, markdown_generator, calculator, notes_scratchpad
"""
import sys
import json
import math
import ast
import operator
import logging
from typing import Optional
from fastmcp import FastMCP

# All debug output MUST go to stderr so it doesn't corrupt stdio JSON-RPC
logging.basicConfig(stream=sys.stderr, level=logging.INFO, format="%(asctime)s [MCP] %(message)s")
logger = logging.getLogger(__name__)

mcp = FastMCP("ForgeX MCP Server")

# ─── In-memory notes store (shared across agent calls) ─────────────────────
_notes: dict[str, str] = {}


# ─── Tool 1: Web Search ─────────────────────────────────────────────────────
@mcp.tool
def web_search(query: str, max_results: int = 5) -> str:
    """
    Search the web for market data, competitors, trends, and startup insights.
    Returns a formatted string of search results.
    """
    try:
        from duckduckgo_search import DDGS
        with DDGS() as ddgs:
            results = list(ddgs.text(query, max_results=max_results))
        if not results:
            return f"No results found for: {query}"
        output_lines = [f"Search results for: '{query}'\n"]
        for i, r in enumerate(results, 1):
            title = r.get("title", "N/A")
            body = r.get("body", "")[:300]
            href = r.get("href", "")
            output_lines.append(f"{i}. {title}\n   {body}\n   Source: {href}\n")
        return "\n".join(output_lines)
    except Exception as e:
        logger.error(f"web_search error: {e}")
        return f"Web search encountered an error: {str(e)}. Using cached knowledge only."


# ─── Tool 2: File Reader ────────────────────────────────────────────────────
@mcp.tool
def file_reader(path: str) -> str:
    """
    Read a local text file and return its content.
    Useful for reading reference documents, templates, or configuration files.
    """
    try:
        with open(path, "r", encoding="utf-8") as f:
            content = f.read()
        return content[:8000] if len(content) > 8000 else content
    except FileNotFoundError:
        return f"[FileReader] File not found: {path}"
    except Exception as e:
        logger.error(f"file_reader error: {e}")
        return f"[FileReader] Error reading {path}: {str(e)}"


# ─── Tool 3: Markdown Generator ─────────────────────────────────────────────
@mcp.tool
def markdown_generator(
    title: str,
    sections: str,
    include_toc: bool = False
) -> str:
    """
    Generate structured Markdown from a JSON-encoded sections dictionary.
    sections should be a JSON string like: {"Overview": "text...", "Features": ["item1", "item2"]}
    Returns formatted Markdown document.
    """
    try:
        data = json.loads(sections)
        lines = [f"# {title}\n"]
        if include_toc:
            lines.append("## Table of Contents\n")
            for heading in data.keys():
                anchor = heading.lower().replace(" ", "-")
                lines.append(f"- [{heading}](#{anchor})")
            lines.append("")
        for heading, content in data.items():
            lines.append(f"## {heading}\n")
            if isinstance(content, list):
                for item in content:
                    lines.append(f"- {item}")
                lines.append("")
            else:
                lines.append(str(content))
                lines.append("")
        return "\n".join(lines)
    except json.JSONDecodeError as e:
        return f"[MarkdownGenerator] Invalid JSON in sections: {e}"
    except Exception as e:
        logger.error(f"markdown_generator error: {e}")
        return f"[MarkdownGenerator] Error: {str(e)}"


# ─── Tool 4: Calculator ─────────────────────────────────────────────────────
# Safe evaluator — only allows arithmetic
_SAFE_OPS = {
    ast.Add: operator.add, ast.Sub: operator.sub,
    ast.Mult: operator.mul, ast.Div: operator.truediv,
    ast.Pow: operator.pow, ast.Mod: operator.mod,
    ast.USub: operator.neg, ast.UAdd: operator.pos,
}

def _safe_eval(node):
    if isinstance(node, ast.Constant) and isinstance(node.value, (int, float)):
        return node.value
    if isinstance(node, ast.BinOp):
        op = _SAFE_OPS.get(type(node.op))
        if op is None:
            raise ValueError(f"Unsupported operator: {type(node.op).__name__}")
        return op(_safe_eval(node.left), _safe_eval(node.right))
    if isinstance(node, ast.UnaryOp):
        op = _SAFE_OPS.get(type(node.op))
        if op is None:
            raise ValueError(f"Unsupported operator: {type(node.op).__name__}")
        return op(_safe_eval(node.operand))
    if isinstance(node, ast.Call):
        if isinstance(node.func, ast.Name) and node.func.id in {"sqrt", "log", "ceil", "floor", "abs"}:
            fn = getattr(math, node.func.id, __builtins__.get(node.func.id) if isinstance(__builtins__, dict) else getattr(__builtins__, node.func.id, None))
            if fn:
                return fn(*[_safe_eval(a) for a in node.args])
    raise ValueError(f"Unsupported expression node: {type(node).__name__}")


@mcp.tool
def calculator(expression: str) -> str:
    """
    Safely evaluate a mathematical expression for market sizing, pricing, and revenue modeling.
    Supports +, -, *, /, **, %, sqrt(), log(), ceil(), floor(), abs().
    Example: '1500000 * 0.02' → '30000.0'
    """
    try:
        tree = ast.parse(expression.strip(), mode="eval")
        result = _safe_eval(tree.body)
        return f"{expression} = {result}"
    except Exception as e:
        logger.error(f"calculator error for '{expression}': {e}")
        return f"[Calculator] Error evaluating '{expression}': {str(e)}"


# ─── Tool 5: Notes Scratchpad ───────────────────────────────────────────────
@mcp.tool
def notes_scratchpad(action: str, key: str, value: Optional[str] = None) -> str:
    """
    Shared key-value memory store for agents to collaborate across calls.
    Actions: 'set' (store value), 'get' (retrieve value), 'list' (all keys), 'clear' (reset all).
    Example: notes_scratchpad('set', 'market_size', '$150B') → stores the value.
    """
    action = action.lower().strip()
    if action == "set":
        if value is None:
            return "[Notes] Cannot set a note with no value."
        _notes[key] = value
        return f"[Notes] Stored '{key}' = '{value}'"
    elif action == "get":
        result = _notes.get(key)
        if result is None:
            return f"[Notes] Key '{key}' not found."
        return f"[Notes] '{key}' = '{result}'"
    elif action == "list":
        if not _notes:
            return "[Notes] No notes stored yet."
        return "[Notes] All stored keys:\n" + "\n".join(f"  - {k}: {v}" for k, v in _notes.items())
    elif action == "clear":
        _notes.clear()
        return "[Notes] All notes cleared."
    else:
        return f"[Notes] Unknown action '{action}'. Use: set, get, list, clear."


if __name__ == "__main__":
    logger.info("ForgeX MCP Server starting on stdio transport...")
    mcp.run()
