#  Multi-Agent AI Research System

An intelligent, multi-agent research assistant that automates the process of information discovery, web scraping, research report generation, and AI-powered quality evaluation using LangChain, LangGraph, and Google Gemini.

The system uses specialized AI agents to transform a research topic into a structured, detailed, and professionally written research report with supporting source URLs.

---

## Overview

The **Multi-Agent AI Research System** is designed to simplify and automate complex research tasks through collaboration between specialized AI agents.

Instead of relying on a single LLM to perform the entire research process, the system divides the workflow into multiple stages. Each agent is responsible for a specific task, including searching the web, extracting relevant information, generating reports, and reviewing the final output.

The system combines web search, web scraping, LLM-powered reasoning, and structured prompt engineering to produce informative research reports.

##  Key Features

- **Multi-Agent Architecture:** Uses specialized AI agents to handle different research responsibilities.
- **Automated Web Search:** Retrieves relevant information and sources using the Tavily Search API.
- **Intelligent Web Scraping:** Extracts meaningful webpage content using BeautifulSoup.
- **AI-Powered Research Writing:** Generates structured and detailed research reports using Google Gemini.
- **AI-Based Critic Agent:** Evaluates generated reports and provides scores, strengths, and improvement suggestions.
- **LangGraph Agent Orchestration:** Creates tool-enabled agents and manages their execution.
- **LCEL Pipelines:** Uses LangChain Expression Language to compose prompts, language models, and output parsers.
- **Interactive Web Interface:** Provides a browser-based interface through FastAPI.
- **Live Progress Updates:** Streams research-stage updates to the frontend.

---

##  System Architecture

The project follows a sequential multi-agent research architecture.

### Architecture Workflow

```text
                 USER INPUT
                     |
                     v
           Research Topic / Query
                     |
                     v
          +----------------------+
          |    SEARCH AGENT      |
          |                      |
          | Google Gemini LLM    |
          | Tavily Search Tool   |
          +----------------------+
                     |
                     v
          Relevant Search Results
                     |
                     v
          +----------------------+
          |    READER AGENT      |
          |                      |
          | Google Gemini LLM    |
          | BeautifulSoup        |
          | Web Scraping Tool    |
          +----------------------+
                     |
                     v
             Extracted Content
                     |
                     v
          +----------------------+
          |     WRITER CHAIN     |
          |                      |
          | ChatPromptTemplate   |
          | Google Gemini LLM    |
          | StrOutputParser      |
          +----------------------+
                     |
                     v
              Research Report
                     |
                     v
          +----------------------+
          |     CRITIC CHAIN     |
          |                      |
          | Report Evaluation    |
          | Score and Feedback   |
          +----------------------+
                     |
                     v
             FINAL OUTPUT
```

---

##  Complete Project Workflow

### Step 1: User Input

The user provides a research topic through the command-line interface or the web interface.

Example:

```text
What is the impact of war on the stock market?
```

The research topic is passed to the research pipeline.

### Step 2: Search Agent

The Search Agent is responsible for discovering relevant information about the given research topic.

**Technologies:**
- Google Gemini
- LangChain Agents
- Tavily Search API
- LangGraph

**Responsibilities:**
- Understand the research query.
- Search the web for relevant information.
- Retrieve up to five search results.
- Collect webpage titles, URLs, and content snippets.
- Identify useful research sources.

### Step 3: Reader Agent

The Reader Agent performs deeper information extraction from relevant web sources.

**Technologies:**
- Google Gemini
- BeautifulSoup
- Requests
- LangChain Agents

**Responsibilities:**
- Analyze the search results.
- Select a relevant webpage URL.
- Fetch webpage content using Requests.
- Parse HTML using BeautifulSoup.
- Remove unnecessary elements such as scripts, styles, navigation, and footer sections.
- Extract meaningful textual information.

### Step 4: Writer Chain

The Writer Chain combines the search results and extracted webpage content to generate a structured research report.

**Technologies:**
- ChatPromptTemplate
- Google Gemini
- LangChain Expression Language (LCEL)
- StrOutputParser

The generated report follows this structure:

1. Introduction
2. Key Findings
3. Conclusion
4. Sources

The report is designed to provide detailed, factual, and organized information about the research topic.

### Step 5: Critic Chain

The Critic Chain evaluates the generated research report.

It reviews the report and provides:

- Overall quality score out of 10.
- Strengths of the report.
- Areas that need improvement.
- Final verdict.

This additional evaluation stage helps assess the quality and completeness of the generated research.

### Step 6: Final Output

The system presents the generated research report and critic feedback to the user.

The result is a complete research workflow that combines information discovery, content extraction, report generation, and AI-powered evaluation.

---

##  Tech Stack

| Technology | Purpose |
|---|---|
| Python | Core programming language |
| LangChain | LLM integration and agent creation |
| LangGraph | Agent orchestration |
| Google Gemini | Large Language Model |
| Tavily API | Web search and information retrieval |
| BeautifulSoup | HTML parsing and web scraping |
| Requests | HTTP requests and webpage fetching |
| LCEL | Prompt and model pipeline composition |
| FastAPI | Backend API and web application |
| Pydantic | Request validation |
| Python-dotenv | Environment variable management |
| Rich | Enhanced terminal output |
| Uvicorn | ASGI application server |

---

##  Project Structure

```text
Multi_Agent_AI_Research_System/
│
├── frontend/
│   └──                  # Frontend application files
│
├── agents.py            # Search and Reader agents,
│                        # Writer and Critic chains
│
├── tools.py             # Tavily search and web scraping tools
│
├── pipeline.py          # Main research execution pipeline
│
├── server.py            # FastAPI backend and streaming endpoint
│
├── requirements.txt     # Python dependencies
│
├── .env                 # API keys and environment variables
│
├── .gitignore           # Git ignored files
│
└── README.md            # Project documentation
```

---

##  Installation and Setup

Follow these steps to run the project locally.

### 1. Clone the Repository

```bash
git clone https://github.com/surya999610/Multi_Agent_AI_Research_System.git
```

Navigate to the project directory:

```bash
cd Multi_Agent_AI_Research_System
```

### 2. Create a Virtual Environment

Using `uv`:

```bash
uv venv
```

Activate it on Windows PowerShell:

```powershell
.venv\Scripts\activate
```

### 3. Install Dependencies

Using uv:

```bash
uv pip install -r requirements.txt
```

Install the additional packages used by the current Gemini and FastAPI implementation:

```bash
uv pip install langchain-google-genai fastapi uvicorn rich
```

### 4. Configure Environment Variables

Create a `.env` file in the root directory.

Add your API keys:

```env
GOOGLE_API_KEY=your_gemini_api_key
TAVILY_API_KEY=your_tavily_api_key
```

**Get your API keys:**

- Google Gemini: https://aistudio.google.com/apikey
- Tavily: https://tavily.com/

Never upload your `.env` file or expose your API keys on GitHub.

### 5. Run the Application

**Option A: Command-Line Interface**

Run the research pipeline:

```bash
python pipeline.py
```

Enter your research topic when prompted.

**Option B: Web Application**

Start the FastAPI server:

```bash
uvicorn server:app --reload
```

Open your browser:

```text
http://127.0.0.1:8000
```

The web application sends research requests to the backend through the `/api/research` endpoint.

---

##  Environment Variables

| Variable | Description |
|---|---|
| `GOOGLE_API_KEY` | Google Gemini API authentication |
| `TAVILY_API_KEY` | Tavily Search API authentication |

---

##  Important Concepts Implemented

This project demonstrates practical implementation of several modern AI engineering concepts.

**1. AI Agents**

Tool-enabled LLM agents that can reason about tasks and invoke external tools.

**2. Multi-Agent Systems**

A specialized workflow in which different agents handle separate responsibilities.

**3. ReAct Agent Pattern**

Reasoning and tool execution through LangChain's agent framework.

**4. Tool Calling**

Connecting LLMs with external capabilities such as web search and webpage extraction.

**5. LangGraph**

Agent execution and orchestration using LangGraph.

**6. LCEL (LangChain Expression Language)**

Composing reusable LLM workflows using prompt templates, models, and output parsers.

**7. Prompt Engineering**

Designing structured prompts for research writing and report evaluation.

**8. Web Scraping**

Extracting relevant information from webpages using Requests and BeautifulSoup.

---

##  Future Improvements

- [ ] Add multiple LLM providers, including OpenAI and Mistral.
- [ ] Implement parallel execution of research agents.
- [ ] Add more specialized research agents.
- [ ] Implement source verification and fact-checking.
- [ ] Add automatic report export to PDF and Markdown.
- [ ] Improve research quality through iterative critic feedback.
- [ ] Add persistent memory for previous research sessions.
- [ ] Introduce advanced LangGraph state management.
- [ ] Add citation tracking and source reliability scoring.
- [ ] Improve error handling, retries, and API rate-limit management.

---

##  Project Objectives

The primary objective of this project is to explore how multiple AI agents can collaborate to automate complex research tasks.

It demonstrates how LLMs, external tools, agent orchestration, web scraping, and structured prompting can be combined to build an intelligent research assistant.

---

##  Author

**Surya Gautam**

Data Science | Machine Learning | Deep Learning | Generative AI | Agentic AI

- LinkedIn: https://www.linkedin.com/in/surya-gautam-03bba6286/

---

*Built with Python, LangChain, LangGraph, Google Gemini, and Tavily.*
