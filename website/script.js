const INF = Infinity;

let selectedAlgorithm = "brute";
let currentGraph = null;
let generatedCount = 0;

const algorithmInfo = {
    brute: {
        name: "Brute Force",
        time: "O(V!)",
        space: "O(V)",
        explanation: [
            "Start from the selected source location.",
            "Explore every possible simple path without visiting a location twice.",
            "Calculate the distance of every path reaching the destination.",
            "Choose the path with the minimum distance."
        ]
    },
    divide: {
        name: "Divide and Conquer",
        time: "O(V³ log V)",
        space: "O(V² log V)",
        explanation: [
            "Represent the delivery network as a distance matrix.",
            "Recursively divide the matrix exponent into smaller parts.",
            "Combine smaller results using min-plus matrix multiplication.",
            "Use the resulting distance matrix to reconstruct the shortest route."
        ]
    },
    dynamic: {
        name: "Dynamic Programming (Bellman-Ford)",
        time: "O(VE)",
        space: "O(V)",
        explanation: [
            "Set the source distance to zero and all other distances to infinity.",
            "Consider every directed edge and relax it when a shorter route is found.",
            "Repeat for at most V - 1 passes, stopping early if no distance changes.",
            "Use parent locations to reconstruct the shortest route."
        ]
    },
    greedy: {
        name: "Greedy (Dijkstra)",
        time: "O(V²)",
        space: "O(V)",
        explanation: [
            "Set the source distance to zero and all other distances to infinity.",
            "Select the unvisited location with the smallest known distance.",
            "Update the distances of its unvisited neighbours when a shorter route is found.",
            "Repeat until the destination is selected or no reachable location remains."
        ]
    }
};

function showError(message) {
    document.getElementById("errorMessage").textContent = message;
}

function clearError() {
    document.getElementById("errorMessage").textContent = "";
}

// Save existing form values before generating new fields
function getExistingInput() {
    const names = [];
    const distances = [];
    let source = 0;
    let destination = 1;

    for (let i = 0; i < generatedCount; i++) {
        const nameField = document.getElementById(`location${i}`);

        if (nameField) {
            names.push(nameField.value);
        }

        distances[i] = [];

        for (let j = 0; j < generatedCount; j++) {
            const field = document.getElementById(`distance${i}_${j}`);
            distances[i][j] = field ? field.value : "0";
        }
    }

    const sourceField = document.getElementById("source");
    const destinationField = document.getElementById("destination");

    if (sourceField) source = Number(sourceField.value);
    if (destinationField) destination = Number(destinationField.value);

    return { names, distances, source, destination };
}

// Generate location and distance input fields
function generateFields() {
    const count = Number(document.getElementById("locationCount").value);

    if (!Number.isInteger(count) || count < 2 || count > 8) {
        showError("Enter a number of locations between 2 and 8.");
        return;
    }

    clearError();

    const oldData = getExistingInput();
    const oldCount = generatedCount;

    const locationInputs = document.getElementById("locationInputs");
    const matrixInputs = document.getElementById("matrixInputs");

    let locationHTML = `
        <h3>Location Names</h3>
        <p>Enter a unique name for each location.</p>
    `;

    for (let i = 0; i < count; i++) {
        let name = oldData.names[i];

        if (name === undefined) {
            name = `Location ${i + 1}`;
        }

        locationHTML += `
            <label>Location ${i + 1}</label>
            <input type="text" id="location${i}"
                   value="${escapeHTML(name)}"
                   placeholder="Enter location name">
        `;
    }

    locationHTML += `
        <h3>Starting and Destination Locations</h3>

        <label for="source">Starting Location</label>
        <select id="source"></select>

        <label for="destination">Destination Location</label>
        <select id="destination"></select>
    `;

    locationInputs.innerHTML = locationHTML;

    const sourceSelect = document.getElementById("source");
    const destinationSelect = document.getElementById("destination");

    for (let i = 0; i < count; i++) {
        sourceSelect.add(new Option(`Location ${i + 1}`, i));
        destinationSelect.add(new Option(`Location ${i + 1}`, i));
    }

    sourceSelect.value = oldData.source < count ? oldData.source : 0;

    const newDestination =
        oldData.destination < count ? oldData.destination : 1;

    destinationSelect.value =
        newDestination === Number(sourceSelect.value)
            ? (Number(sourceSelect.value) === 0 ? 1 : 0)
            : newDestination;

    let matrixHTML = `
        <table class="matrix-table">
            <tr>
                <th>From / To</th>
    `;

    for (let i = 0; i < count; i++) {
        matrixHTML += `<th>${i + 1}</th>`;
    }

    matrixHTML += `</tr>`;

    for (let i = 0; i < count; i++) {
        matrixHTML += `<tr><th>${i + 1}</th>`;

        for (let j = 0; j < count; j++) {
            let value = 0;

            if (i === j) {
                value = 0;
            } else if (i < oldCount && j < oldCount) {
                value = oldData.distances[i][j];
            } else if (oldCount === 0 && count === 4) {
                const sample = [
                    [0, 10, 15, 0],
                    [10, 0, 35, 25],
                    [15, 35, 0, 30],
                    [0, 25, 30, 0]
                ];

                value = sample[i][j];
            }

            matrixHTML += `
                <td>
                    <input type="number"
                           id="distance${i}_${j}"
                           value="${value}"
                           min="0"
                           step="1"
                           ${i === j ? "disabled" : ""}
                           aria-label="Distance from location ${i + 1} to ${j + 1}">
                </td>
            `;
        }

        matrixHTML += `</tr>`;
    }

    matrixHTML += `</table>`;
    matrixInputs.innerHTML = matrixHTML;

    generatedCount = count;
    currentGraph = null;

    document.getElementById("result").innerHTML = `
        <h3>Algorithm Results</h3>
        <p>Enter your delivery network and select an algorithm.</p>
    `;
}

// Escape text before inserting location names into HTML
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function formatDistance(value) {
    return value === INF ? "INF" : String(value);
}

function formatRoute(path, names) {
    return path.length
        ? path.map(index => escapeHTML(names[index])).join(" → ")
        : "No route available";
}

function matrixToHTML(matrix, names) {
    let html = `<div class="solution-table-wrap"><table class="matrix-table solution-matrix"><thead><tr><th>From / To</th>`;

    names.forEach(name => {
        html += `<th>${escapeHTML(name)}</th>`;
    });

    html += `</tr></thead><tbody>`;

    matrix.forEach((row, i) => {
        html += `<tr><th>${escapeHTML(names[i])}</th>`;
        row.forEach(value => {
            html += `<td>${formatDistance(value)}</td>`;
        });
        html += `</tr>`;
    });

    html += `</tbody></table></div>`;
    return html;
}

function distanceListHTML(dist, names) {
    return `<div class="solution-table-wrap"><table class="matrix-table solution-matrix">
        <thead><tr><th>Location</th><th>Current shortest distance</th></tr></thead>
        <tbody>${dist.map((value, i) =>
            `<tr><th>${escapeHTML(names[i])}</th><td>${formatDistance(value)}</td></tr>`
        ).join("")}</tbody>
    </table></div>`;
}

// Read and validate user input
function readInput() {
    const count = Number(document.getElementById("locationCount").value);

    if (!Number.isInteger(count) || count < 2 || count > 8) {
        throw new Error("Number of locations must be between 2 and 8.");
    }

    const names = [];

    for (let i = 0; i < count; i++) {
        const name = document.getElementById(`location${i}`).value.trim();

        if (!name) {
            throw new Error(`Enter a name for Location ${i + 1}.`);
        }

        names.push(name);
    }

    if (new Set(names.map(name => name.toLowerCase())).size !== count) {
        throw new Error("Location names must be unique.");
    }

    const source = Number(document.getElementById("source").value);
    const destination = Number(document.getElementById("destination").value);

    if (source === destination) {
        throw new Error("Starting and destination locations must be different.");
    }

    const graph = Array.from({ length: count }, () => Array(count).fill(0));

    for (let i = 0; i < count; i++) {
        for (let j = 0; j < count; j++) {
            if (i === j) continue;

            const input = document.getElementById(`distance${i}_${j}`);
            const value = Number(input.value);

            if (
                input.value.trim() === "" ||
                !Number.isSafeInteger(value) ||
                value < 0
            ) {
                throw new Error("Distances must be non-negative whole numbers.");
            }

            graph[i][j] = value;
        }
    }

    for (let i = 0; i < count; i++) {
        for (let j = i + 1; j < count; j++) {
            if (graph[i][j] !== graph[j][i]) {
                throw new Error(
                    "Road distances must be equal in both directions."
                );
            }
        }
    }

    if (!graph.some((row, i) => row.some((value, j) => i !== j && value > 0))) {
        throw new Error("Enter at least one road distance.");
    }

    return { graph, names, source, destination, count };
}

// 1. BRUTE FORCE
function bruteForce(graph, source, destination) {
    const n = graph.length;
    const visited = Array(n).fill(false);
    let bestDistance = INF;
    let bestPath = [];
    const steps = [];
    let completedPaths = 0;

    steps.push({
        title: "Initialize the search",
        detail: `Start at ${source + 1}. Mark the source as visited. Initially, the best known distance is INF.`
    });

    function search(current, distance, path) {
        if (current === destination) {
            completedPaths++;
            const routeText = path.map(index => `Location ${index + 1}`).join(" → ");

            steps.push({
                title: `Complete path ${completedPaths}`,
                detail: `Reached the destination using ${routeText}. Total distance = ${distance}.`
            });

            if (distance < bestDistance) {
                bestDistance = distance;
                bestPath = [...path];

                steps.push({
                    title: "Update the best solution",
                    detail: `This path is shorter than the previous best. New best distance = ${bestDistance}; best route = ${routeText}.`
                });
            } else {
                steps.push({
                    title: "Keep the previous best",
                    detail: `${distance} is not smaller than the current best distance ${bestDistance}. No update is needed.`
                });
            }
            return;
        }

        for (let next = 0; next < n; next++) {
            if (!visited[next] && graph[current][next] > 0) {
                steps.push({
                    title: "Explore a road",
                    detail: `From Location ${current + 1}, explore Location ${next + 1}. Road distance = ${graph[current][next]}. New route distance = ${distance + graph[current][next]}.`
                });

                visited[next] = true;
                search(next, distance + graph[current][next], [...path, next]);
                visited[next] = false;

                steps.push({
                    title: "Backtrack",
                    detail: `Return to Location ${current + 1} and unmark Location ${next + 1} so another possible route can be explored.`
                });
            }
        }
    }

    visited[source] = true;
    search(source, 0, [source]);

    if (completedPaths === 0) {
        steps.push({
            title: "No valid route",
            detail: "No simple path connects the selected source and destination."
        });
    }

    return { distance: bestDistance, path: bestPath, steps };
}

// Min-plus matrix multiplication.
// Every output cell is the minimum sum through an intermediate location.
function minPlusMultiply(A, B, traceSteps, names, label) {
    const n = A.length;
    const C = Array.from({ length: n }, () => Array(n).fill(INF));

    traceSteps.push({
        title: label,
        detail: "For every pair of locations i and j, calculate A[i][k] + B[k][j] for each intermediate location k, then keep the minimum."
    });

    for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
            for (let k = 0; k < n; k++) {
                C[i][j] = Math.min(C[i][j], A[i][k] + B[k][j]);
            }
        }
    }

    traceSteps.push({
        title: `${label} – resulting matrix`,
        matrix: C
    });

    return C;
}

// Recursive matrix exponentiation
function minPlusPower(A, exponent, traceSteps, names) {
    traceSteps.push({
        title: `Compute matrix power A^${exponent}`,
        detail: exponent === 1
            ? "Base case: A^1 is the original distance matrix."
            : `Divide the exponent ${exponent} into smaller recursive parts.`
    });

    if (exponent === 1) return A;

    const half = minPlusPower(A, Math.floor(exponent / 2), traceSteps, names);
    const squared = minPlusMultiply(
        half,
        half,
        traceSteps,
        names,
        `Combine recursive results to calculate the squared matrix`
    );

    if (exponent % 2 === 0) return squared;

    return minPlusMultiply(
        squared,
        A,
        traceSteps,
        names,
        "Multiply once more by A because the exponent is odd"
    );
}

// 2. DIVIDE AND CONQUER
function divideAndConquer(graph, source, destination, names) {
    const n = graph.length;
    const steps = [];

    const matrix = graph.map((row, i) =>
        row.map((value, j) =>
            i === j ? 0 : value > 0 ? value : INF
        )
    );

    steps.push({
        title: "Step 1 – Build the distance matrix",
        detail: "Replace every missing direct road (0 away from the diagonal) with INF. Keep diagonal values as 0.",
        matrix
    });

    let maxEdges = 1;

    while (maxEdges < n - 1) {
        maxEdges *= 2;
    }

    steps.push({
        title: "Step 2 – Choose the matrix exponent",
        detail: `There are ${n} locations, so a shortest simple path needs at most ${n - 1} edges. The implementation chooses ${maxEdges} as the next power of 2 that is at least ${n - 1}.`
    });

    const shortest = minPlusPower(matrix, maxEdges, steps, names);
    const bestDistance = shortest[source][destination];

    steps.push({
        title: "Step 3 – Read the shortest distance",
        detail: `The matrix entry from ${names[source]} to ${names[destination]} is ${formatDistance(bestDistance)}.`,
        matrix: shortest
    });

    if (bestDistance === INF) {
        steps.push({
            title: "No route exists",
            detail: "The destination cannot be reached from the source."
        });
        return { distance: INF, path: [], steps };
    }

    const path = [source];
    const visited = Array(n).fill(false);
    let current = source;
    visited[current] = true;

    steps.push({
        title: "Step 4 – Reconstruct the route",
        detail: `Start route reconstruction at ${names[source]}. At each step, choose a direct unvisited neighbour whose road distance plus its remaining shortest distance equals the current shortest distance.`
    });

    while (current !== destination) {
        let nextLocation = -1;

        for (let next = 0; next < n; next++) {
            if (
                !visited[next] &&
                graph[current][next] > 0 &&
                shortest[next][destination] !== INF &&
                graph[current][next] + shortest[next][destination] ===
                    shortest[current][destination]
            ) {
                nextLocation = next;
                break;
            }
        }

        if (nextLocation === -1) {
            throw new Error("Could not reconstruct the Divide and Conquer route.");
        }

        steps.push({
            title: `Choose ${names[nextLocation]}`,
            detail: `${names[current]} → ${names[nextLocation]} costs ${graph[current][nextLocation]}. Remaining shortest distance from ${names[nextLocation]} to ${names[destination]} is ${shortest[nextLocation][destination]}. Their sum equals ${shortest[current][destination]}.`
        });

        current = nextLocation;
        visited[current] = true;
        path.push(current);
    }

    steps.push({
        title: "Final route",
        detail: `Shortest route: ${path.map(index => names[index]).join(" → ")}. Total distance = ${bestDistance}.`
    });

    return { distance: bestDistance, path, steps };
}

// 3. DYNAMIC PROGRAMMING: BELLMAN-FORD
function bellmanFord(graph, source, destination, names) {
    const n = graph.length;
    const dist = Array(n).fill(INF);
    const parent = Array(n).fill(-1);
    const steps = [];
    dist[source] = 0;

    steps.push({
        title: "Step 1 – Initialize distances",
        detail: `Set the source ${names[source]} to 0. Set every other location to INF.`,
        distances: [...dist]
    });

    const edges = [];

    for (let u = 0; u < n; u++) {
        for (let v = 0; v < n; v++) {
            if (graph[u][v] > 0) {
                edges.push([u, v, graph[u][v]]);
            }
        }
    }

    steps.push({
        title: "Step 2 – Build the edge list",
        detail: `The undirected roads are represented in both directions, giving ${edges.length} directed edges for relaxation.`
    });

    for (let i = 0; i < n - 1; i++) {
        let changed = false;
        const updates = [];

        for (const [u, v, weight] of edges) {
            if (dist[u] !== INF && dist[u] + weight < dist[v]) {
                const oldDistance = dist[v];
                dist[v] = dist[u] + weight;
                parent[v] = u;
                changed = true;

                updates.push(
                    `Update ${names[v]}: min(${formatDistance(oldDistance)}, ${names[u]} distance ${dist[u]} + road ${weight}) = ${dist[v]}. Parent of ${names[v]} becomes ${names[u]}.`
                );
            }
        }

        steps.push({
            title: `Step 3 – Pass ${i + 1}`,
            detail: updates.length
                ? updates.join(" ")
                : "No distance was improved during this pass.",
            distances: [...dist]
        });

        if (!changed) {
            steps.push({
                title: "Early stopping",
                detail: "No distance changed in this pass, so another pass cannot improve the result. Stop early."
            });
            break;
        }
    }

    if (dist[destination] === INF) {
        steps.push({
            title: "No route exists",
            detail: `No path connects ${names[source]} to ${names[destination]}.`
        });
        return { distance: INF, path: [], steps };
    }

    const path = [];
    let current = destination;

    while (current !== -1) {
        path.push(current);
        current = parent[current];
    }

    path.reverse();

    steps.push({
        title: "Step 4 – Reconstruct the route",
        detail: `Follow the parent locations backwards from the destination, then reverse the sequence. Final route: ${path.map(index => names[index]).join(" → ")}. Total distance = ${dist[destination]}.`
    });

    return { distance: dist[destination], path, steps };
}

// 4. GREEDY: DIJKSTRA
function dijkstra(graph, source, destination, names) {
    const n = graph.length;
    const dist = Array(n).fill(INF);
    const visited = Array(n).fill(false);
    const parent = Array(n).fill(-1);
    const steps = [];

    dist[source] = 0;

    steps.push({
        title: "Step 1 – Initialize distances",
        detail: `Set the source ${names[source]} to 0. Set every other location to INF. No locations have been visited yet.`,
        distances: [...dist]
    });

    for (let count = 0; count < n; count++) {
        let u = -1;

        for (let i = 0; i < n; i++) {
            if (!visited[i] && (u === -1 || dist[i] < dist[u])) {
                u = i;
            }
        }

        if (u === -1 || dist[u] === INF) {
            steps.push({
                title: "Stop the search",
                detail: "No unvisited reachable location remains."
            });
            break;
        }

        visited[u] = true;

        steps.push({
            title: `Step ${count + 2} – Select ${names[u]}`,
            detail: `Select ${names[u]} because it has the smallest known distance (${dist[u]}) among all unvisited locations. Mark it visited.`,
            distances: [...dist]
        });

        if (u === destination) {
            steps.push({
                title: "Destination selected",
                detail: `The destination ${names[destination]} has been selected. Because all road weights are non-negative, its shortest distance is now final.`
            });
            break;
        }

        const updates = [];

        for (let v = 0; v < n; v++) {
            if (
                !visited[v] &&
                graph[u][v] > 0 &&
                dist[u] + graph[u][v] < dist[v]
            ) {
                const oldDistance = dist[v];
                dist[v] = dist[u] + graph[u][v];
                parent[v] = u;

                updates.push(
                    `${names[v]}: min(${formatDistance(oldDistance)}, ${dist[u]} + ${graph[u][v]}) = ${dist[v]}; parent becomes ${names[u]}.`
                );
            }
        }

        steps.push({
            title: `Relax neighbours of ${names[u]}`,
            detail: updates.length
                ? updates.join(" ")
                : "No neighbouring distance was improved.",
            distances: [...dist]
        });
    }

    if (dist[destination] === INF) {
        steps.push({
            title: "No route exists",
            detail: `No path connects ${names[source]} to ${names[destination]}.`
        });
        return { distance: INF, path: [], steps };
    }

    const path = [];
    let current = destination;

    while (current !== -1) {
        path.push(current);
        current = parent[current];
    }

    path.reverse();

    steps.push({
        title: "Final route",
        detail: `Follow the parent locations to reconstruct the route: ${path.map(index => names[index]).join(" → ")}. Total distance = ${dist[destination]}.`
    });

    return { distance: dist[destination], path, steps };
}

function renderStep(step, index, names) {
    let content = `<section class="solution-step">
        <h5>Step ${index + 1}: ${escapeHTML(step.title)}</h5>
        <p>${escapeHTML(step.detail || "")}</p>`;

    if (step.matrix) {
        content += matrixToHTML(step.matrix, names);
    }

    if (step.distances) {
        content += distanceListHTML(step.distances, names);
    }

    content += `</section>`;
    return content;
}

// Display algorithm results, including the actual working generated by the algorithm
function displayResult(algorithm, result, data) {
    const info = algorithmInfo[algorithm];
    const resultDiv = document.getElementById("result");

    const route = formatRoute(result.path, data.names);

    const distance = result.distance === INF
        ? "No route available"
        : `${result.distance} distance units`;

    const stepsHTML = result.steps && result.steps.length
        ? result.steps.map((step, index) =>
            renderStep(step, index, data.names)
        ).join("")
        : "<p>No step details are available.</p>";

    resultDiv.innerHTML = `
        <h3>${info.name}</h3>

        <h4>Algorithm Overview</h4>
        <ol>
            ${info.explanation.map(step => `<li>${step}</li>`).join("")}
        </ol>

        <h4>Step-by-Step Problem Solution</h4>
        <p>The following steps are generated from the input you entered and the actual execution of this algorithm.</p>
        <div class="solution-steps">
            ${stepsHTML}
        </div>

        <h4>Time Complexity</h4>
        <p>${info.time}</p>

        <h4>Space Complexity</h4>
        <p>${info.space}</p>

        <h4>Shortest Delivery Route</h4>
        <p>${route}</p>

        <h4>Minimum Delivery Distance</h4>
        <p><strong>${distance}</strong></p>

        <p>Starting Location: ${escapeHTML(data.names[data.source])}</p>
        <p>Destination Location: ${escapeHTML(data.names[data.destination])}</p>
    `;
}

// Run selected algorithm
function runAlgorithm(algorithm) {
    try {
        clearError();

        const data = readInput();
        currentGraph = data;

        let result;

        if (algorithm === "brute") {
            result = bruteForce(data.graph, data.source, data.destination);
        } else if (algorithm === "divide") {
            result = divideAndConquer(
                data.graph,
                data.source,
                data.destination,
                data.names
            );
        } else if (algorithm === "dynamic") {
            result = bellmanFord(
                data.graph,
                data.source,
                data.destination,
                data.names
            );
        } else {
            result = dijkstra(
                data.graph,
                data.source,
                data.destination,
                data.names
            );
        }

        displayResult(algorithm, result, data);

    } catch (error) {
        showError(error.message);
    }
}

// Button events
document.getElementById("generateButton")
    .addEventListener("click", generateFields);

document.getElementById("solveButton")
    .addEventListener("click", () => runAlgorithm(selectedAlgorithm));

document.querySelectorAll("[data-algorithm]").forEach(button => {
    button.addEventListener("click", () => {
        selectedAlgorithm = button.dataset.algorithm;
        runAlgorithm(selectedAlgorithm);
    });
});

// Generate initial fields
generateFields();