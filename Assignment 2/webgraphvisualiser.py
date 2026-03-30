from crawlerrank import build_web_graph
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
import math

def visualise_web_graph(web_graph):
    fig, ax = plt.subplots(1, 1, figsize=(20, 20))
    ax.set_aspect("equal")
    ax.set_xlim(-2.8, 2.8)
    ax.set_ylim(-2.8, 2.8)
    ax.axis("off")

    all_urls = sorted(web_graph.keys(), key=lambda u: hash(u) % 360)
    n = len(all_urls)

    # Draw edges
    for i, url in enumerate(all_urls):
        targets = web_graph[url]
        for target in targets:
            target_i = all_urls.index(target)
            x1, y1 = math.cos(i / n * 2 * math.pi), math.sin(i / n * 2 * math.pi)
            x2, y2 = math.cos(target_i / n * 2 * math.pi), math.sin(target_i / n * 2 * math.pi)
            # ax.plot([x1, x2], [y1, y2], color="lightgray", zorder=1)
            ax.annotate("",
                xy=(x2, y2), 
                xycoords="data",
                xytext=(x1, y1), 
                textcoords="data",
                arrowprops=dict(
                    arrowstyle="-|>", 
                    color="black", 
                    lw=1.5,
                    shrinkA=10,
                    shrinkB=10
                )
            )
    
    # Draw nodes
    for i, url in enumerate(all_urls):
        x, y = math.cos(i / n * 2 * math.pi), math.sin(i / n * 2 * math.pi)
        ax.scatter(x, y, s=300, color="skyblue", edgecolor="black", zorder=2)

        angle = math.atan2(y, x)
        angle_deg = math.degrees(angle)
        label_offset = 0.1
        lx = x + label_offset * math.cos(angle)
        ly = y + label_offset * math.sin(angle)

        # For labels on the left half, flip 180° so text stays readable
        if angle_deg > 90 or angle_deg < -90:
            rotation = angle_deg + 180
            ha = "right"
        else:
            rotation = angle_deg
            ha = "left"

        ax.annotate(url, (lx, ly),
            ha=ha, va="center",
            fontsize=10,
            fontweight="bold",
            color="#4c94d8",
            rotation=rotation,
            rotation_mode="anchor"
        )

    # Save
    fig.savefig("web_graph.png", bbox_inches="tight")
    plt.close(fig)

if __name__ == "__main__":
    visualise_web_graph(build_web_graph())




