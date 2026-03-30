import networkx as nx
from pagerank import pagerank_algorithm, log_execution

def build_web_graph():
    """Small directed web graph (represented as a dictionary of URLs and their outlinks)"""
    web_graph = {
        "https://en.wikipedia.org/wiki/Machine_learning": [
            "https://en.wikipedia.org/wiki/Neural_network",
            "https://openai.com/research/gpt4",
            "https://pytorch.org/docs/stable",
        ],
        "https://en.wikipedia.org/wiki/Neural_network": [
            "https://en.wikipedia.org/wiki/Machine_learning",
            "https://en.wikipedia.org/wiki/Deep_learning",
            "https://openai.com/research/gpt4",
        ],
        "https://en.wikipedia.org/wiki/Deep_learning": [
            "https://en.wikipedia.org/wiki/Neural_network",
            "https://openai.com/blog/scaling-laws",
            "https://arxiv.org/abs/2301.00002",
        ],
        "https://openai.com/research/gpt4": [
            "https://arxiv.org/abs/2301.00001",
            "https://openai.com/blog/scaling-laws",
        ],
        "https://openai.com/blog/scaling-laws": [
            "https://openai.com/research/gpt4",
            "https://arxiv.org/abs/2301.00002",
        ],
        "https://arxiv.org/abs/2301.00001": [
            "https://arxiv.org/abs/2301.00002",
            "https://github.com/research/ml-project",
        ],
        "https://arxiv.org/abs/2301.00002": [
            "https://en.wikipedia.org/wiki/Deep_learning",
            "https://pytorch.org/docs/stable",
        ],
        "https://arxiv.org/abs/2301.00003": [
            "https://arxiv.org/abs/2301.00001",
            "https://news.mit.edu/ai-research",
        ],
        "https://pytorch.org/docs/stable": [
            "https://pytorch.org/tutorials/beginner",
            "https://github.com/pytorch/pytorch",
        ],
        "https://pytorch.org/tutorials/beginner": [
            "https://pytorch.org/docs/stable",
        ],
        "https://github.com/pytorch/pytorch": [
            "https://pytorch.org/docs/stable",
        ],
        "https://github.com/research/ml-project": [
            "https://arxiv.org/abs/2301.00001",
        ],
        "https://news.mit.edu/ai-research": [
            "https://en.wikipedia.org/wiki/Machine_learning",
            "https://arxiv.org/abs/2301.00003",
            "https://openai.com/research/gpt4",
        ],
        "https://nytimes.com/ai-revolution": [
            "https://openai.com/research/gpt4",
            "https://en.wikipedia.org/wiki/Machine_learning",
        ],
        "https://stackoverflow.com/questions/pytorch-help": [
            "https://pytorch.org/docs/stable",
            "https://github.com/pytorch/pytorch",
        ]
    }

    return web_graph

@log_execution
def compute_pagerank(web_graph, p=0.15):
    """Compute PageRank scores for the web graph."""

    # Convert the web graph dictionary into a NetworkX directed graph
    G = nx.DiGraph()
    for source, targets in web_graph.items():
        # G.add_node(source)
        for target in targets:
            G.add_edge(source, target)

    # Compute PageRank using algorithm from pagerank.py
    return pagerank_algorithm(G, p=p)

def display_pagerank(pagerank_scores):

    print("Average PageRank score: {:.6f}".format(sum(pagerank_scores.values()) / len(pagerank_scores)))
    print("Min PageRank score: {:.6f}".format(min(pagerank_scores.values())))
    print("Max PageRank score: {:.6f}".format(max(pagerank_scores.values())))

    print("\nAll URLs with PageRank scores and crawl permissions:")
    for i, url in enumerate(pagerank_scores.keys(), 1):
        print(f"  {i:2d}. PR={pagerank_scores[url]:.6f}  {url}")

def display_top_pagerank(pagerank_scores, k=10):
    print(f"\nTop {k} URLs by PageRank score:")
    ranked = sorted(pagerank_scores.items(), key=lambda x: x[1], reverse=True)[:k]
    for i, (url, score) in enumerate(ranked, 1):
        print(f"  {i}. PR={score:.6f}  {url}")

if __name__ == "__main__":

    # Build graph and compute PageRank
    web_graph = build_web_graph()
    pagerank_scores = compute_pagerank(web_graph)

    all_urls = sorted(pagerank_scores.keys(), key=lambda u: pagerank_scores[u], reverse=True)
    n = len(all_urls)
    k = 10

    print(f"\nWeb graph: {len(web_graph)} pages with outlinks, {n} total unique URLs")

    display_pagerank(pagerank_scores)
    display_top_pagerank(pagerank_scores, k=k)