from flask import Flask, render_template, request, jsonify

app = Flask(__name__)


def thomas_algorithm(a, b, c, d):
    """
    Solves a tridiagonal system using the Thomas Algorithm.

    a: lower diagonal (length n-1), a[0] unused typically; index from 1..n-1
    b: main diagonal (length n)
    c: upper diagonal (length n-1)
    d: right-hand side (length n)

    Returns solution vector x.
    """
    n = len(d)
    # Make copies to avoid mutation
    a = [0.0] + [float(v) for v in a]   # 1-indexed: a[1]..a[n-1]
    b = [float(v) for v in b]
    c = [float(v) for v in c] + [0.0]   # c[0]..c[n-2], pad end
    d = [float(v) for v in d]

    steps = []

    # Forward sweep
    c_prime = [0.0] * n
    d_prime = [0.0] * n

    c_prime[0] = c[0] / b[0]
    d_prime[0] = d[0] / b[0]

    steps.append({
        "phase": "forward",
        "i": 0,
        "c_prime": round(c_prime[0], 8),
        "d_prime": round(d_prime[0], 8),
        "w": None
    })

    for i in range(1, n):
        w = b[i] - a[i] * c_prime[i - 1]
        c_prime[i] = c[i] / w if i < n - 1 else 0.0
        d_prime[i] = (d[i] - a[i] * d_prime[i - 1]) / w
        steps.append({
            "phase": "forward",
            "i": i,
            "w": round(w, 8),
            "c_prime": round(c_prime[i], 8),
            "d_prime": round(d_prime[i], 8)
        })

    # Back substitution
    x = [0.0] * n
    x[n - 1] = d_prime[n - 1]
    steps.append({
        "phase": "backward",
        "i": n - 1,
        "x": round(x[n - 1], 8)
    })

    for i in range(n - 2, -1, -1):
        x[i] = d_prime[i] - c_prime[i] * x[i + 1]
        steps.append({
            "phase": "backward",
            "i": i,
            "x": round(x[i], 8)
        })

    return [round(v, 8) for v in x], steps


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/calculate", methods=["POST"])
def calculate():
    data = request.get_json()
    try:
        a = data["a"]   # lower diagonal, length n-1
        b = data["b"]   # main diagonal, length n
        c = data["c"]   # upper diagonal, length n-1
        d = data["d"]   # RHS, length n

        n = len(b)
        if len(a) != n - 1 or len(c) != n - 1 or len(d) != n:
            return jsonify({"error": "Dimension mismatch. Need: |a|=n-1, |b|=n, |c|=n-1, |d|=n"}), 400

        if n < 2:
            return jsonify({"error": "System must have at least 2 equations."}), 400

        x, steps = thomas_algorithm(a, b, c, d)
        return jsonify({"solution": x, "steps": steps, "n": n})

    except (KeyError, TypeError, ValueError) as e:
        return jsonify({"error": str(e)}), 400


if __name__ == "__main__":
    app.run(debug=True)
