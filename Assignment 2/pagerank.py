import networkx as nx
import time
import numpy as np
import sys

def log_execution(func):
    def wrapper(*args, **kwargs):
        print(f"\n[Log] Executing {func.__name__}...")
        start = time.time()
        result = func(*args, **kwargs)
        end = time.time()
        print(f"[Log] Finished {func.__name__} in {(end - start) * 1000:.0f} ms")
        return result
    return wrapper

@log_execution
def load_graph(filename):
    G = nx.DiGraph()
    with open(filename, 'r') as f:
        for line in f:
            line = line.strip()
            if line.startswith('#') or not line:
                continue
            try:
                from_node, to_node = map(int, line.split())
                G.add_edge(from_node, to_node)
            except ValueError:
                continue
    return G

@log_execution
def pagerank_closed_form(G, p=0.5):
    nodes = list(G.nodes())
    n = len(nodes)

    # Compute M
    M = nx.to_numpy_array(G, nodelist=nodes).T
    forward_link_count = M.sum(axis=0)
    for i in range(n):
        if forward_link_count[i] > 0:
            M[:, i] /= forward_link_count[i]
        else:
            M[:, i] = 1/n

    # I - (1 - p) · M
    A = np.eye(n) - (1-p) * M

    # p · E
    B = np.full(n, p/n)

    # Solve for R where A · R = B
    try:
        pagerank = np.linalg.solve(A, B)
        
    except np.linalg.LinAlgError:
        print("Error: Matrix is singular or ill-conditioned.")
        return None
    pagerank = {node: pagerank[i] for i, node in enumerate(nodes)}

    return pagerank

@log_execution
def pagerank_algorithm(G, p=0.5, iterations=100000, tolerance=1e-6):
    nodes = list(G.nodes())
    n = len(nodes)
    
    # Initialize PageRank scores
    pagerank = {node: 1.0 / n for node in nodes}
    
    # Precompute outgoing links
    forward_links = {
        node: list(G.successors(node)) 
        if G.out_degree(node) > 0 else [] 
        for node in nodes
    }
    
    # Iterate until PageRank converges
    for iteration in range(iterations):
        prev_pagerank = pagerank.copy()

        dangling_rank = sum(
            prev_pagerank[node] for node in nodes 
            if len(forward_links[node]) == 0
        )
        
        for node in nodes:
            # Teleportation (p · E)[nodeIndex]
            rank = p / n
            
            
            # Dangling node
            rank += (1-p) * dangling_rank / n

            # Link ((1-p) · M · R)[nodeIndex]
            for back_links in G.predecessors(node):
                out_degree = len(forward_links[back_links])
                if out_degree > 0:
                    rank += (1-p) * prev_pagerank[back_links] / out_degree

            
            pagerank[node] = rank
        
        # Check convergence
        delta = sum(abs(pagerank[node] - prev_pagerank[node]) for node in nodes)
        if delta < tolerance:
            print(f"Converged at iteration {iteration+1}")
            break
        elif iteration == iterations - 1:
            print("Reached maximum iterations without convergence.")
    
    return pagerank

def evaluate_pagerank(G, pagerank, method):
    rank_scores = list(pagerank.values())
    top_nodes = sorted(pagerank.items(), key=lambda x: x[1], reverse=True)[:10]
    
    print(f"\n--- Results ({method}) ---")
    print(f"Average PageRank: {sum(rank_scores) / len(rank_scores):.6f}")
    print(f"Max PageRank: {max(rank_scores):.6f}")
    print(f"Min PageRank: {min(rank_scores):.6f}")
    print("\nTop 10 Pages:")
    for rank, (node, score) in enumerate(top_nodes, 1):
        print(f"{rank}. Node {node}: {score:.6f}")

if __name__ == "__main__":
    # Load and process graph
    filename = "web-Google_10k.txt"

    if len(sys.argv) < 2:
        print("Usage: python pagerank.py [p value (0-1)]")
        print("Defaulting to p = 0.15")
        p = 0.15
    else:
        try:
            p = float(sys.argv[1])
            if not (0 <= p <= 1):
                raise ValueError
        except ValueError:
            print("Invalid p value. Please provide a number between 0 and 1.")
            sys.exit(1)
        except:
            print("Unexpected error:", sys.exc_info()[0])
            sys.exit(1)

    G = load_graph(filename)

    # Compute PageRank
    pagerank_cf = pagerank_closed_form(G, p=p)
    pagerank_al = pagerank_algorithm(G, p=p)
    
    # Evaluate
    if pagerank_cf is not None:
        evaluate_pagerank(G, pagerank_cf, "Closed-Form")
    evaluate_pagerank(G, pagerank_al, "Power Iteration")