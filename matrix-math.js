function formatNumber(number) {
    if (Math.abs(number) < 0.000000001) {
        return "0";
    }

    const sign = number < 0 ? -1 : 1;
    const target = Math.abs(number);
    const maxDenominator = 1000000;
    let value = target;
    let previousNumerator = 0;
    let numerator = 1;
    let previousDenominator = 1;
    let denominator = 0;
    let bestNumerator = Math.round(target);
    let bestDenominator = 1;

    for (let iteration = 0; iteration < 64; iteration++) {
        const whole = Math.floor(value);
        const nextNumerator = whole * numerator + previousNumerator;
        const nextDenominator = whole * denominator + previousDenominator;
        if (nextDenominator > maxDenominator) break;

        previousNumerator = numerator;
        numerator = nextNumerator;
        previousDenominator = denominator;
        denominator = nextDenominator;
        bestNumerator = numerator;
        bestDenominator = denominator;

        if (Math.abs(numerator / denominator - target) < 1e-10) break;
        const remainder = value - whole;
        if (remainder < 1e-12) break;
        value = 1 / remainder;
    }

    let divisorA = Math.abs(bestNumerator);
    let divisorB = bestDenominator;
    while (divisorB !== 0) {
        const remainder = divisorA % divisorB;
        divisorA = divisorB;
        divisorB = remainder;
    }
    bestNumerator /= divisorA;
    bestDenominator /= divisorA;

    if (bestDenominator === 1) {
        return String(sign * bestNumerator);
    }
    return (sign < 0 ? "−" : "") + bestNumerator + "/" + bestDenominator;
}

function formatMatrixInline(matrix) {
    const rows = [];
    for (let row = 0; row < matrix.length; row++) {
        const values = [];
        for (let column = 0; column < matrix[row].length; column++) {
            values.push(formatNumber(matrix[row][column]));
        }
        rows.push("[" + values.join(", ") + "]");
    }
    return "[" + rows.join(", ") + "]";
}

function toSubscript(number) {
    const digits = "₀₁₂₃₄₅₆₇₈₉";
    return String(number).split("").map(function (digit) {
        return digits[Number(digit)];
    }).join("");
}

function joinExpansionTerms(terms) {
    let expression = "";
    for (let i = 0; i < terms.length; i++) {
        const sign = i % 2 === 0 ? 1 : -1;
        if (i === 0) {
            expression = sign === 1 ? terms[i] : "− (" + terms[i] + ")";
        } else {
            expression += sign === 1 ? " + (" + terms[i] + ")" : " − (" + terms[i] + ")";
        }
    }
    return expression;
}

function addMatrices(matrixA, matrixB, sign) {
    const result = [];
    for (let row = 0; row < matrixA.length; row++) {
        result[row] = [];
        for (let column = 0; column < matrixA[row].length; column++) {
            result[row][column] = matrixA[row][column] + sign * matrixB[row][column];
        }
    }
    return result;
}

function multiplyMatrices(matrixA, matrixB) {
    const rowsA = matrixA.length;
    const columnsA = matrixA[0].length;
    const rowsB = matrixB.length;
    const columnsB = matrixB[0].length;
    if (columnsA !== rowsB) {
        throw new Error("Perkalian tidak bisa dilakukan: jumlah kolom A harus sama dengan jumlah baris B.");
    }

    const result = [];
    const lines = [];

    for (let row = 0; row < rowsA; row++) {
        result[row] = [];
        for (let column = 0; column < columnsB; column++) {
            let total = 0;
            const parts = [];

            for (let i = 0; i < columnsA; i++) {
                total += matrixA[row][i] * matrixB[i][column];
                parts.push("(" + formatNumber(matrixA[row][i]) + " × " + formatNumber(matrixB[i][column]) + ")");
            }

            result[row][column] = total;
            lines.push("C" + toSubscript(row + 1) + toSubscript(column + 1) + " (baris " + (row + 1) + " × kolom " + (column + 1) + "): " + parts.join(" + ") + " = " + formatNumber(total));
        }
    }

    return { result: result, lines: lines };
}

function transposeMatrix(matrix) {
    const result = [];
    for (let row = 0; row < matrix[0].length; row++) {
        result[row] = [];
        for (let column = 0; column < matrix.length; column++) {
            result[row][column] = matrix[column][row];
        }
    }
    return result;
}

function getMinor(matrix, excludedRow, excludedColumn) {
    const minor = [];
    for (let row = 0; row < matrix.length; row++) {
        if (row === excludedRow) {
            continue;
        }

        const minorRow = [];
        for (let column = 0; column < matrix.length; column++) {
            if (column !== excludedColumn) {
                minorRow.push(matrix[row][column]);
            }
        }
        minor.push(minorRow);
    }
    return minor;
}

function getDeterminant(matrix) {
    if (matrix.length === 0) {
        return 1;
    }

    if (matrix.length === 1) {
        return matrix[0][0];
    }

    if (matrix.length === 2) {
        return matrix[0][0] * matrix[1][1] - matrix[0][1] * matrix[1][0];
    }

    let determinant = 0;
    for (let column = 0; column < matrix.length; column++) {
        const sign = column % 2 === 0 ? 1 : -1;
        determinant += sign * matrix[0][column] * getDeterminant(getMinor(matrix, 0, column));
    }
    return determinant;
}

function getDeterminantSteps(matrix, label, lines, counter) {
    const size = matrix.length;
    const determinantLabel = "det(" + label + ")";

    if (size === 1) {
        lines.push(determinantLabel + " = " + formatNumber(matrix[0][0]));
        return matrix[0][0];
    }

    if (size === 2) {
        const result = getDeterminant(matrix);
        lines.push(
            determinantLabel + " = (" + formatNumber(matrix[0][0]) + " × " + formatNumber(matrix[1][1]) +
            ") − (" + formatNumber(matrix[0][1]) + " × " + formatNumber(matrix[1][0]) +
            ") = " + formatNumber(result)
        );
        return result;
    }

    const minors = [];
    const minorNames = [];
    const symbolicTerms = [];
    const numericTerms = [];

    for (let column = 0; column < size; column++) {
        const minor = getMinor(matrix, 0, column);
        const minorName = "M" + toSubscript(counter.next);
        counter.next++;
        const minorDeterminant = getDeterminant(minor);

        minors.push(minor);
        minorNames.push(minorName);
        symbolicTerms.push(formatNumber(matrix[0][column]) + " × det(" + minorName + ")");
        numericTerms.push(formatNumber(matrix[0][column]) + " × " + formatNumber(minorDeterminant));
    }

    lines.push("Ekspansi baris pertama: " + determinantLabel + " = " + joinExpansionTerms(symbolicTerms));

    for (let column = 0; column < size; column++) {
        lines.push(minorNames[column] + " (minor dari " + label + ", hapus baris 1 kolom " + (column + 1) + ") = " + formatMatrixInline(minors[column]));
        getDeterminantSteps(minors[column], minorNames[column], lines, counter);
    }

    const result = getDeterminant(matrix);
    lines.push(determinantLabel + " = " + joinExpansionTerms(numericTerms) + " = " + formatNumber(result));
    return result;
}

function makeInverse(matrix, determinant, matrixLabel) {
    const cofactors = [];
    const cofactorLines = [];
    const matrixLines = [];
    const inverseLines = [];

    for (let row = 0; row < matrix.length; row++) {
        cofactors[row] = [];
        for (let column = 0; column < matrix.length; column++) {
            const sign = (row + column) % 2 === 0 ? 1 : -1;
            const minor = getMinor(matrix, row, column);
            const minorDeterminant = getDeterminant(minor);
            const cofactor = sign * minorDeterminant;
            const minorName = "M" + toSubscript(row + 1) + toSubscript(column + 1);
            const cofactorName = "C" + toSubscript(row + 1) + toSubscript(column + 1);

            cofactors[row][column] = cofactor;
            cofactorLines.push(minorName + " untuk " + cofactorName + " = " + formatMatrixInline(minor));
            cofactorLines.push(cofactorName + " = " + (sign === 1 ? "1" : "−1") + " × det(" + minorName + ") = " +
                (sign === 1 ? "1" : "−1") + " × " + formatNumber(minorDeterminant) + " = " + formatNumber(cofactor));
        }
    }

    const adjoint = transposeMatrix(cofactors);
    const inverse = [];
    matrixLines.push("Matriks kofaktor C = " + formatMatrixInline(cofactors));
    matrixLines.push("Adjoin(" + matrixLabel + ") = transpose(C) = " + formatMatrixInline(adjoint));

    for (let row = 0; row < matrix.length; row++) {
        inverse[row] = [];
        for (let column = 0; column < matrix.length; column++) {
            inverse[row][column] = adjoint[row][column] / determinant;
            inverseLines.push(matrixLabel + "⁻¹" + toSubscript(row + 1) + toSubscript(column + 1) + " = " +
                formatNumber(adjoint[row][column]) + " ÷ " + formatNumber(determinant) + " = " +
                formatNumber(inverse[row][column]));
        }
    }
    return {
        matrix: inverse,
        cofactorLines: cofactorLines,
        matrixLines: matrixLines,
        inverseLines: inverseLines
    };
}

function formatAugmentedMatrix(matrix, size) {
    const rows = [];
    for (let row = 0; row < matrix.length; row++) {
        const left = matrix[row].slice(0, size).map(formatNumber).join(", ");
        const right = matrix[row].slice(size).map(formatNumber).join(", ");
        rows.push("[" + left + " | " + right + "]");
    }
    return "[" + rows.join(", ") + "]";
}

function calculateInverseByObe(matrix, matrixLabel) {
    const size = matrix.length;
    const augmented = matrix.map(function (row, rowIndex) {
        return row.concat(Array.from({ length: size }, function (_, columnIndex) {
            return rowIndex === columnIndex ? 1 : 0;
        }));
    });
    const lines = ["Susun matriks augmentasi [" + matrixLabel + " | I] = " + formatAugmentedMatrix(augmented, size)];

    for (let pivotIndex = 0; pivotIndex < size; pivotIndex++) {
        let pivotRow = pivotIndex;
        for (let row = pivotIndex + 1; row < size; row++) {
            if (Math.abs(augmented[row][pivotIndex]) > Math.abs(augmented[pivotRow][pivotIndex])) {
                pivotRow = row;
            }
        }

        if (Math.abs(augmented[pivotRow][pivotIndex]) < 0.0000000001) {
            return null;
        }

        if (pivotRow !== pivotIndex) {
            const temporaryRow = augmented[pivotIndex];
            augmented[pivotIndex] = augmented[pivotRow];
            augmented[pivotRow] = temporaryRow;
            lines.push(
                "Tukar R" + (pivotIndex + 1) + " ↔ R" + (pivotRow + 1) + ": " +
                formatAugmentedMatrix(augmented, size)
            );
        }

        const pivot = augmented[pivotIndex][pivotIndex];
        for (let column = 0; column < size * 2; column++) {
            augmented[pivotIndex][column] /= pivot;
            if (Math.abs(augmented[pivotIndex][column]) < 0.0000000001) {
                augmented[pivotIndex][column] = 0;
            }
        }
        augmented[pivotIndex][pivotIndex] = 1;
        lines.push(
            "R" + (pivotIndex + 1) + " ← R" + (pivotIndex + 1) + " ÷ " + formatNumber(pivot) +
            ": " + formatAugmentedMatrix(augmented, size)
        );

        for (let row = 0; row < size; row++) {
            if (row === pivotIndex) {
                continue;
            }

            const factor = augmented[row][pivotIndex];
            if (Math.abs(factor) < 0.0000000001) {
                augmented[row][pivotIndex] = 0;
                continue;
            }

            for (let column = 0; column < size * 2; column++) {
                augmented[row][column] -= factor * augmented[pivotIndex][column];
                if (Math.abs(augmented[row][column]) < 0.0000000001) {
                    augmented[row][column] = 0;
                }
            }
            augmented[row][pivotIndex] = 0;
            lines.push(
                "R" + (row + 1) + " ← R" + (row + 1) + " − (" + formatNumber(factor) + ")R" +
                (pivotIndex + 1) + ": " + formatAugmentedMatrix(augmented, size)
            );
        }
    }

    const inverse = augmented.map(function (row) {
        return row.slice(size);
    });
    lines.push(matrixLabel + "⁻¹ = " + formatMatrixInline(inverse));
    return { matrix: inverse, lines: lines };
}
