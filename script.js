function runOperation(operation, matrixLabel, inverseMethod) {
    const rowsA = matrixControls.A.rows;
    const columnsA = matrixControls.A.columns;
    const rowsB = matrixControls.B.rows;
    const columnsB = matrixControls.B.columns;
    let matrixA;
    let matrixB;

    const isBinaryOperation = operation === "add" || operation === "subtract" || operation === "multiply";
    try {
        if (isBinaryOperation || matrixLabel === "A") {
            matrixA = createMatrix(matrixAContainer, rowsA, columnsA, "A");
        }
        if (isBinaryOperation || matrixLabel === "B") {
            matrixB = createMatrix(matrixBContainer, rowsB, columnsB, "B");
        }
    } catch (error) {
        resetResult("Input matriks belum valid", "");
        showError(error.message);
        return;
    }

    const selectedMatrix = matrixLabel === "A" ? matrixA : matrixB;

    if (operation === "add" || operation === "subtract") {
        if (rowsA !== rowsB || columnsA !== columnsB) {
            resetResult("Ukuran matriks belum sesuai", "");
            showError("Penjumlahan dan pengurangan memerlukan ukuran matriks A dan B yang sama.");
            return;
        }
        const isAddition = operation === "add";
        resetResult(isAddition ? "Penjumlahan A + B" : "Pengurangan A − B", "Setiap elemen dihitung dengan posisi yang sama.");
        showInitialMatrices([
            { label: "A", matrix: matrixA },
            { label: "B", matrix: matrixB }
        ]);
        const result = addMatrices(matrixA, matrixB, isAddition ? 1 : -1);
        const lines = [];
        const symbol = isAddition ? "+" : "−";

        for (let row = 0; row < rowsA; row++) {
            for (let column = 0; column < columnsA; column++) {
                lines.push(
                    "C" + toSubscript(row + 1) + toSubscript(column + 1) + " = A" +
                    toSubscript(row + 1) + toSubscript(column + 1) + " " + symbol + " B" +
                    toSubscript(row + 1) + toSubscript(column + 1) + " = " +
                    formatNumber(matrixA[row][column]) + " " + symbol + " " +
                    formatNumber(matrixB[row][column]) + " = " + formatNumber(result[row][column])
                );
            }
        }

        showMatrix(result);
        showSteps("Langkah perhitungan tiap elemen", lines);
        return;
    }

    if (operation === "multiply") {
        try {
            const multiplication = multiplyMatrices(matrixA, matrixB);
            resetResult("Perkalian A × B", "Setiap elemen hasil berasal dari perkalian baris dengan kolom.");
            showInitialMatrices([
                { label: "A", matrix: matrixA },
                { label: "B", matrix: matrixB }
            ]);
            showMatrix(multiplication.result);
            showSteps("Langkah perkalian baris-kali-kolom", multiplication.lines);
        } catch (error) {
            resetResult("Perkalian matriks", "");
            showError(error.message);
        }
        return;
    }

    if (operation === "transpose") {
        const selectedRows = selectedMatrix.length;
        const selectedColumns = selectedMatrix[0].length;
        resetResult("Transpose " + matrixLabel + "ᵀ", "Baris pada matriks " + matrixLabel + " menjadi kolom pada hasil.");
        showInitialMatrices([{ label: matrixLabel, matrix: selectedMatrix }]);
        const result = transposeMatrix(selectedMatrix);
        const lines = [];
        for (let row = 0; row < selectedColumns; row++) {
            for (let column = 0; column < selectedRows; column++) {
                lines.push(
                    matrixLabel + "ᵀ" + toSubscript(row + 1) + toSubscript(column + 1) + " = " + matrixLabel +
                    toSubscript(column + 1) + toSubscript(row + 1) + " = " +
                    formatNumber(selectedMatrix[column][row])
                );
            }
        }
        showMatrix(result);
        showSteps("Perpindahan baris menjadi kolom", lines);
        return;
    }

    if (operation === "trace") {
        const diagonal = [];
        const lines = [];
        let trace = 0;
        const productName = matrixLabel + matrixLabel + "ᵀ";

        for (let row = 0; row < selectedMatrix.length; row++) {
            const terms = [];
            let diagonalValue = 0;
            for (let column = 0; column < selectedMatrix[row].length; column++) {
                const value = selectedMatrix[row][column];
                diagonalValue += value * value;
                terms.push("(" + formatNumber(value) + ")²");
            }
            diagonal.push(diagonalValue);
            trace += diagonalValue;
            lines.push(
                "(" + productName + ")" + toSubscript(row + 1) + toSubscript(row + 1) + " = " +
                terms.join(" + ") + " = " + formatNumber(diagonalValue)
            );
        }

        lines.push(
            "tr(" + productName + ") = " + diagonal.map(formatNumber).join(" + ") +
            " = " + formatNumber(trace)
        );
        resetResult("Trace tr(" + productName + ")", "Trace dihitung dari jumlah elemen diagonal " + productName + ".");
        showInitialMatrices([{ label: matrixLabel, matrix: selectedMatrix }]);
        const number = document.createElement("p");
        number.className = "number-result";
        number.textContent = formatNumber(trace);
        resultContainer.appendChild(number);
        showSteps("Menghitung trace dari " + productName, lines);
        return;
    }

    if (operation === "scale") {
        const scalarInput = document.getElementById("matrix" + matrixLabel + "Scalar");
        const scalarText = scalarInput.value.trim().replace(/−/g, "-");
        const scalarParts = scalarText.split("/");
        let scalar = NaN;

        if (scalarText !== "" && scalarParts.length === 1) {
            scalar = Number(scalarText.replace(",", "."));
        } else if (scalarParts.length === 2 &&
            scalarParts[0].trim() !== "" && scalarParts[1].trim() !== "") {
            const numerator = Number(scalarParts[0].trim().replace(",", "."));
            const denominator = Number(scalarParts[1].trim().replace(",", "."));
            if (Number.isFinite(numerator) && Number.isFinite(denominator) && denominator !== 0) {
                scalar = numerator / denominator;
            } else if (denominator === 0) {
                scalarInput.focus();
                scalarInput.select();
                resetResult("Skalar belum valid", "");
                showError("Penyebut skalar tidak boleh 0.");
                return;
            }
        }

        if (!Number.isFinite(scalar)) {
            scalarInput.focus();
            scalarInput.select();
            resetResult("Skalar belum valid", "");
            showError("Masukkan skalar berupa angka atau pecahan yang valid.");
            return;
        }

        const result = selectedMatrix.map(function (row) {
            return row.map(function (value) {
                return scalar * value;
            });
        });
        const lines = [];
        for (let row = 0; row < selectedMatrix.length; row++) {
            for (let column = 0; column < selectedMatrix[row].length; column++) {
                lines.push(
                    "(" + formatNumber(scalar) + matrixLabel + ")" + toSubscript(row + 1) +
                    toSubscript(column + 1) + " = " + formatNumber(scalar) + " × " +
                    formatNumber(selectedMatrix[row][column]) + " = " +
                    formatNumber(result[row][column])
                );
            }
        }
        resetResult("Perkalian skalar " + formatNumber(scalar) + matrixLabel, "Setiap elemen matriks dikalikan dengan skalar k.");
        showInitialMatrices([{ label: matrixLabel, matrix: selectedMatrix }]);
        showMatrix(result);
        showSteps("Langkah perkalian skalar", lines);
        return;
    }

    if (selectedMatrix.length !== selectedMatrix[0].length) {
        resetResult("Ukuran matriks belum sesuai", "");
        showError("Determinan, invers, dan kofaktor hanya berlaku untuk matriks persegi. Pilih jumlah baris dan kolom yang sama.");
        return;
    }

    if (operation === "cofactor") {
        const rowIndex = Number(document.getElementById("matrix" + matrixLabel + "CofactorRow").value) - 1;
        const columnIndex = Number(document.getElementById("matrix" + matrixLabel + "CofactorColumn").value) - 1;
        const minor = selectedMatrix
            .filter(function (_, row) {
                return row !== rowIndex;
            })
            .map(function (row) {
                return row.filter(function (_, column) {
                    return column !== columnIndex;
                });
            });
        const minorDeterminant = getDeterminant(minor);
        const sign = (rowIndex + columnIndex) % 2 === 0 ? 1 : -1;
        const cofactor = sign * minorDeterminant;
        const rowSubscript = toSubscript(rowIndex + 1);
        const columnSubscript = toSubscript(columnIndex + 1);

        resetResult(
            "Kofaktor C" + rowSubscript + columnSubscript + " matriks " + matrixLabel,
            "Cᵢⱼ = (−1)⁽ⁱ⁺ʲ⁾ × Mᵢⱼ, dengan Mᵢⱼ determinan minor."
        );
        showInitialMatrices([{ label: matrixLabel, matrix: selectedMatrix }]);
        const number = document.createElement("p");
        number.className = "number-result";
        number.textContent = formatNumber(cofactor);
        resultContainer.appendChild(number);
        showSteps("Langkah mencari kofaktor", [
            "Minor M" + rowSubscript + columnSubscript + " diperoleh dengan menghapus baris " +
            (rowIndex + 1) + " dan kolom " + (columnIndex + 1) + ": " + formatMatrixInline(minor),
            "M" + rowSubscript + columnSubscript + " = det(minor) = " + formatNumber(minorDeterminant),
            "C" + rowSubscript + columnSubscript + " = (−1)^(" + (rowIndex + 1) + "+" +
            (columnIndex + 1) + ") × M" + rowSubscript + columnSubscript + " = " +
            formatNumber(sign) + " × " + formatNumber(minorDeterminant) + " = " + formatNumber(cofactor)
        ]);
        return;
    }

    const determinant = getDeterminant(selectedMatrix);
    if (operation === "determinant") {
        resetResult("Determinan matriks " + matrixLabel, "Determinan dihitung dengan ekspansi kofaktor.");
        showInitialMatrices([{ label: matrixLabel, matrix: selectedMatrix }]);
        const number = document.createElement("p");
        number.className = "number-result";
        number.textContent = formatNumber(determinant);
        resultContainer.appendChild(number);
        const lines = [];
        getDeterminantSteps(selectedMatrix, matrixLabel, lines, { next: 1 });
        showSteps("Rincian ekspansi kofaktor", lines);
        return;
    }

    const selectedInverseMethod = inverseMethod || inverseMethodSelect.value;
    if (selectedInverseMethod === "obe") {
        resetResult(
            "Invers matriks " + matrixLabel + "⁻¹ dengan OBE",
            "Gunakan operasi baris elementer pada matriks augmentasi [" + matrixLabel + " | I]."
        );
        showInitialMatrices([{ label: matrixLabel, matrix: selectedMatrix }]);
        if (Math.abs(determinant) < 0.000000001) {
            showError("Matriks ini tidak memiliki invers karena determinannya sama dengan 0.");
            return;
        }

        const inverseByObe = calculateInverseByObe(selectedMatrix, matrixLabel);
        if (!inverseByObe) {
            showError("OBE tidak menemukan pivot yang valid; matriks ini tidak memiliki invers.");
            return;
        }
        showMatrix(inverseByObe.matrix);
        showSteps("Langkah operasi baris elementer (OBE)", inverseByObe.lines);
        return;
    }

    resetResult("Invers matriks " + matrixLabel + "⁻¹", "Invers dihitung dengan metode adjoin: " + matrixLabel + "⁻¹ = adjoin(" + matrixLabel + ") ÷ det(" + matrixLabel + ").");
    showInitialMatrices([{ label: matrixLabel, matrix: selectedMatrix }]);
    const determinantLines = [];
    getDeterminantSteps(selectedMatrix, matrixLabel, determinantLines, { next: 1 });

    if (Math.abs(determinant) < 0.000000001) {
        showError("Matriks ini tidak memiliki invers karena determinannya sama dengan 0.");
        determinantLines.push("Karena det(" + matrixLabel + ") = 0, matriks " + matrixLabel + " tidak memiliki invers.");
        showSteps("Pemeriksaan determinan", determinantLines);
        return;
    }

    const inverse = makeInverse(selectedMatrix, determinant, matrixLabel);
    showMatrix(inverse.matrix);
    showSteps("1. Menghitung determinan", determinantLines);
    showSteps("2. Menghitung kofaktor", inverse.cofactorLines);
    showSteps("3. Menyusun matriks adjoin", inverse.matrixLines);
    showSteps("4. Menghitung elemen invers", inverse.inverseLines);
}

const operationButtons = document.querySelectorAll("[data-operation]");
for (let i = 0; i < operationButtons.length; i++) {
    operationButtons[i].addEventListener("click", function () {
        const operation = this.dataset.operation;
        activeOperation = operation;
        activeMatrixTarget = this.dataset.matrixTarget || "A";
        inverseMethodSelect.disabled = operation !== "inverse";
        for (let buttonIndex = 0; buttonIndex < operationButtons.length; buttonIndex++) {
            operationButtons[buttonIndex].classList.toggle("active", operationButtons[buttonIndex] === this);
        }
        runOperation(operation, activeMatrixTarget, inverseMethodSelect.value);
    });
}

inverseMethodSelect.addEventListener("change", function () {
    if (activeOperation === "inverse") {
        runOperation(activeOperation, activeMatrixTarget, inverseMethodSelect.value);
    }
});

document.getElementById("clearButton").addEventListener("click", clearMatrices);

renderMatrices();
