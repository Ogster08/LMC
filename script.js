const memory = document.getElementById("memory");

for (let i = 0; i < 100; i++) {
    const cell = document.createElement("div");
    cell.className = "cell";
    const input = document.createElement("input");
    input.type = "number";
    input.max = "999";
    input.min = "0";
    input.defaultValue = "000";
    const text = document.createElement("span");
    text.appendChild(document.createTextNode(i.toString()));
    cell.appendChild(text);
    cell.appendChild(input);
    memory.appendChild(cell);
};

memory.addEventListener("focusin", (event) => {
    const input = event.target;
    input.dataset.oldValue = input.value;
    input.value = "";
});

memory.addEventListener("focusout", (event) => {
    const input = event.target;
    if (input.value === "") {
        input.value = input.dataset.oldValue;
        return;
    }

    let value = Math.floor(parseFloat(input.value));
    if (!Number.isInteger(value)) {
        value = 0;
    } else {
        value = Math.min(999, Math.max(value, 0));
    }

    input.value = value.toString().padStart(3, "0");
});

const CPUcells = [...document.getElementById("CPU").getElementsByClassName("cell")];
for (const element of CPUcells) {
    const label = document.createElement("span");
    label.appendChild(document.createTextNode(element.id));

    const text = document.createElement("input");
    text.max = "999";
    text.min = "-999";
    text.type = "number";
    text.disabled = true;
    if (element.id === "input") {
        text.value = "";
        text.addEventListener("focusin", () => {
            text.value = "";
        });
        text.addEventListener("change", () => {
            if (!text.checkValidity()) text.value = "";
        });
        text.addEventListener("keypress", (e) => {
            if (e.key === "Enter") {
                text.blur();
            }
        });
    }
    else {
        text.value = "0";
    }
    element.appendChild(label);
    element.appendChild(text);
}

const pc = document.querySelector("#pc input");
const mar = document.querySelector("#mar input");
const mdr = document.querySelector("#mdr input");
const cir = document.querySelector("#cir input");
const acc = document.querySelector("#accumulator input");
const input = document.querySelector("#input input");
const output = document.querySelector("#output input");

const code_area = document.getElementById("code");
code_area.addEventListener("keydown", (e) => {
    console.log(e.key);
    if (e.key === "Tab") {
        e.preventDefault();
        code_area.setRangeText('\t', code_area.selectionStart, code_area.selectionEnd, 'end');
    }
});

async function run() {
    document.querySelectorAll("#CPU .cell input").forEach(i => i.value = 0);

    console.log("Running code...");
    const input_text_array = code_area.value.toUpperCase().split("\n")
        .map(line => line.includes("//") ? line.slice(0, line.indexOf("//")) : line)
        .map(line => line.replaceAll(/\s+/g, ' ').trim().split(" "))
        .filter(line => {
            if (line.length === 0 || line.length > 3) throw new Error("Error while parsing: " + JSON.stringify(line));
            if (line.every(value => value.trim().length === 0)) return false;
            return true;
        });
    console.log(input_text_array);
    binary = assembler(input_text_array);
    console.log(binary);

    memoryCells = memory.getElementsByTagName("input");
    for (i = 0; i < memoryCells.length; i++) {
        memoryCells[i].value = i < binary.length ? binary[i].toString().padStart(3, "0") : "000";
    }

    let halted = false;

    while (!halted) {
        instruction = memoryCells[parseInt(pc.value)].value;
        if (["901", "902"].includes(instruction)) {
            cir.value = instruction;
        } else {
            cir.value = instruction[0] + "00";
            mar.value = instruction.substring(1);
        }
        pc.value++;
        switch (cir.value) {
            case "000":
                halted = true;
                break;
            case "100":
                mdr.value = memoryCells[parseInt(mar.value)].value;
                acc.value = parseInt(acc.value) + parseInt(mdr.value);
                break;
            case "200":
                mdr.value = memoryCells[parseInt(mar.value)].value;
                acc.value = parseInt(acc.value) - parseInt(mdr.value);
                break;
            case "300":
                mdr.value = acc.value;
                memoryCells[parseInt(mar.value)].value = mdr.value;
                break;
            case "500":
                mdr.value = memoryCells[parseInt(mar.value)].value;
                acc.value = mdr.value;
                break;
            case "600":
                pc.value = mar.value;
                break;
            case "700":
                if (parseInt(acc.value) === 0) {
                    pc.value = mar.value;
                }
                break;
            case "800":
                if (parseInt(acc.value) >= 0) {
                    pc.value = mar.value;
                }
                break;
            case "901":
                consoleText.value = "Waiting for user input...";
                input.value = "";
                input.disabled = false;
                input.focus();
                await getInput(input);
                input.disabled = true;
                input.blur();
                mdr.value = input.value;
                acc.value = mdr.value;
                consoleText.value = consoleText.defaultValue;
                break;
            case "902":
                mdr.value = acc.value;
                output.value = mdr.value;
                break;
            default:
                break;
        }
        console.log("looped");
    }

}

opCodes = {
    "ADD": 100,
    "SUB": 200,
    "STA": 300,
    "LDA": 500,
    "BRA": 600,
    "BRZ": 700,
    "BRP": 800,
    "INP": 901,
    "OUT": 902,
    "HLT": 0,
    "DAT": 0
};


// [
// [ label, inst, operand ]
// ]

function assembler(LMC_code) {
    variables = {};
    binary = Array(LMC_code.length);
    for (const [index, line] of LMC_code.entries()) {
        if (!(line[0] in opCodes)) {
            variables[line[0]] = index;
            line.shift();
        }
    }
    console.log(variables);
    console.log(LMC_code);
    for (const [index, line] of LMC_code.entries()) {
        value = opCodes[line[0]];
        if (line.length > 1) {
            if (!Number.isNaN(parseInt(line[1]))) {
                value += parseInt(line[1]);
            } else {
                value += parseInt(variables[line[1]]);
            }
        }
        binary[index] = value;
    }
    return binary;
}

const consoleText = document.getElementById("console");

function getInput(input) {
    return new Promise((resolve) => {
        input.addEventListener("blur", () => {
            resolve(input.value);
        }, { once: true });
    });
} 