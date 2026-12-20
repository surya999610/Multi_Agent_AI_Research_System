from langchain.tools import tool
import requests
from bs4 import BeautifulSoup
from tavily import TavilyClient
import os
from rich import print
from dotenv import load_dotenv
load_dotenv()

tavily = TavilyClient(api_key=os.getenv("TAVILY_API_KEY"))

@tool
def get_webpage_content(query: str) -> str:
    """
    Fetches the content of a webpage based on the provided query.

    Args:
        query (str): The search query to find the webpage.

    Returns:
        str: The content of the webpage.
    """
    # Use Tavily to search for the webpage
    search_results = tavily.search(query=query, max_results=5)

    out = []

    for r in search_results['results']:
        out.append(
            f'Title: {r['title']}\n URL: {r['url']}\n Snippet: {r['content'][:300]}\n'
        )

    return "\n".join(out)

@tool
def scrape_url(url: str) -> str:
    """
    Scrapes the content of a webpage given its URL.

    Args:
        url (str): The URL of the webpage to scrape.

    Returns:
        str: The scraped content of the webpage.
    """
    try:
        resp = requests.get(url, timeout=8, headers={'User-Agent': 'Mozilla/5.0'})
        soup = BeautifulSoup(resp.text, 'html.parser')
        for tag in soup(["script", "style", "nav", "footer"]):
            tag.decompose()
        return soup.get_text(separator=" ", strip=True)[:3000]
    except Exception as e:
        return f"Error fetching the URL: {str(e)}"

    