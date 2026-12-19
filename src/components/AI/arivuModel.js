/**
 * Arivu LLM - Client-Side Emulation
 * =================================
 * High-fidelity JS port of the Tamil LLM rule-based engine,
 * conversational triggers, templates, and bilingual transpilers
 * from C:\LLM\backend\main.py.
 */

// 1. Templates mimicking Python DEMO_TEMPLATES
export const DEMO_TEMPLATES = {
    for_loop: {
        tamil: `// சுழற்சி முறை (For loop)
சுழற்சி i = 0 வரை 10
{
    அச்சிடு(i)
}`,
        python: `# Translated Python Code
for i in range(0, 10 + 1):
    print(i)`
    },
    while_loop: {
        tamil: `// இருக்கும்வரை சுழற்சி (While loop)
எண் எண்ணிக்கை = 0
இருக்கும்வரை (எண்ணிக்கை < 5)
{
    அச்சிடு(எண்ணிக்கை)
    எண்ணிக்கை = எண்ணிக்கை + 1
}`,
        python: `# Translated Python Code
எண்ணிக்கை = 0
while (எண்ணிக்கை < 5):
    print(எண்ணிக்கை)
    எண்ணிக்கை = எண்ணிக்கை + 1`
    },
    if_else: {
        tamil: `// நிபந்தனை (If/Else)
எண் வயது = 20
எனில் (வயது >= 18)
{
    அச்சிடு("வாக்களிக்க தகுதியானவர்")
}
இல்லையெனில்
{
    அச்சிடு("வாக்களிக்க தகுதியற்றவர்")
}`,
        python: `# Translated Python Code
வயது = 20
if (வயது >= 18):
    print("வாக்களிக்க தகுதியானவர்")
else:
    print("வாக்களிக்க தகுதியற்றவர்")`
    },
    function: {
        tamil: `// செயல்பாடு (Function)
செயல்பாடு வணக்கம்(சரம் பெயர்)
{
    அச்சிடு("வணக்கம் " + பெயர்)
}`,
        python: `# Translated Python Code
def வணக்கம்(பெயர்):
    print("வணக்கம் " + பெயர்)`
    },
    class: {
        tamil: `// வகுப்பு (Class)
வகுப்பு மனிதன்
{
    எண் வயது = 0
    சரம் பெயர் = "இயல்புநிலை"
}`,
        python: `# Translated Python Code
class மனிதன்:
    வயது = 0
    பெயர் = "இயல்புநிலை"`
    },
    variable: {
        tamil: `// மாறிகள் (Variables)
எண் வயது = 25
தசமம் விலை = 99.99
சரம் பெயர் = "தமிழ்"
தர்க்கம் சரியானது = உண்மை`,
        python: `# Translated Python Code
வயது = 25
விலை = 99.99
பெயர் = "தமிழ்"
சரியானது = True`
    },
    factorial: {
        tamil: `// Factorial கணக்கிடுதல்
செயல்பாடு காரணி(எண் n)
{
    எண் முடிவு = 1
    சுழற்சி i = 1 வரை n
    {
        முடிவு = முடிவு * i
    }
    திருப்பு முடிவு
}`,
        python: `# Translated Python Code
def காரணி(n):
    முடிவு = 1
    for i in range(1, n + 1):
        முடிவு = முடிவு * i
    return முடிவு`
    },
    fibonacci: {
        tamil: `// Fibonacci தொடர்
எண் அ = 0
எண் ஆ = 1
சுழற்சி i = 0 வரை 10
{
    அச்சிடு(அ)
    எண் தற்காலிகம் = அ + ஆ
    அ = ஆ
    ஆ = தற்காலிகம்
}`,
        python: `# Translated Python Code
அ = 0
ஆ = 1
for i in range(0, 10 + 1):
    print(அ)
    தற்காலிகம் = அ + ஆ
    அ = ஆ
    ஆ = தற்காலிகம்`
    },
    even_odd: {
        tamil: `// இரட்டை / ஒற்றை எண் சரிபார்த்தல்
எனில் (எண் % 2 == 0)
{
    அச்சிடு("இரட்டை")
}
இல்லையெனில்
{
    அச்சிடு("ஒற்றை")
}`,
        python: `# Translated Python Code
if (எண் % 2 == 0):
    print("இரட்டை")
else:
    print("ஒற்றை")`
    }
};

// 2. Translation Helpers
export function transpileTamilToPython(tamilCode) {
    const rawLines = tamilCode.split('\n');
    const processedLines = [];

    // Preprocess to handle single-line bracketless constructs & trailing curlies on definition lines
    for (let line of rawLines) {
        let t = line.trim();
        if (!t) {
            processedLines.push("");
            continue;
        }

        // 1. Separate trailing `{` from control lines
        if (t.endsWith('{') && t.length > 1) {
            const base = t.slice(0, -1).trim();
            processedLines.push(base);
            processedLines.push('{');
            continue;
        }

        // 2. Omission of braces for matching if/while lines with parens
        const isIfOrWhile = /^(if|while|எனில்|இருக்கும்வரை)/i.test(t);
        if (isIfOrWhile) {
            const firstParen = t.indexOf('(');
            if (firstParen !== -1) {
                let depth = 0;
                let matchIdx = -1;
                for (let i = firstParen; i < t.length; i++) {
                    if (t[i] === '(') depth++;
                    else if (t[i] === ')') {
                        depth--;
                        if (depth === 0) {
                            matchIdx = i;
                            break;
                        }
                    }
                }
                if (matchIdx !== -1 && matchIdx < t.length - 1) {
                    const action = t.slice(matchIdx + 1).trim();
                    if (action && !action.startsWith('{') && !action.startsWith('//') && !action.startsWith('#')) {
                        const control = t.slice(0, matchIdx + 1).trim();
                        processedLines.push(control);
                        processedLines.push('{');
                        processedLines.push(`    ${action}`);
                        processedLines.push(`}`);
                        continue;
                    }
                }
            }
        }

        // 3. Omission of braces for for loops
        const forMatch = t.match(/^(சுழற்சி|for|loop)\s+(\w+)\s*=\s*([^\s]+)\s+(வரை|to)\s+([^\s]+)\s+(.+)$/i);
        if (forMatch) {
            const [, keyword, varName, start, toKeyword, end, action] = forMatch;
            if (action && !action.startsWith('{') && !action.startsWith('//') && !action.startsWith('#')) {
                processedLines.push(`${keyword} ${varName} = ${start} ${toKeyword} ${end}`);
                processedLines.push('{');
                processedLines.push(`    ${action}`);
                processedLines.push(`}`);
                continue;
            }
        }

        processedLines.push(line);
    }

    const pyLines = [];
    let indentLevel = 0;

    for (let line of processedLines) {
        let stripped = line.trim();
        if (!stripped) {
            pyLines.push("");
            continue;
        }

        if (stripped === '{') {
            indentLevel++;
            continue;
        }
        if (stripped === '}') {
            indentLevel = Math.max(0, indentLevel - 1);
            continue;
        }

        // Comments
        if (stripped.startsWith('//')) {
            pyLines.push("    ".repeat(indentLevel) + "# " + stripped.slice(2).trim());
            continue;
        }
        if (stripped.startsWith('/*') && stripped.endsWith('*/')) {
            pyLines.push("    ".repeat(indentLevel) + "# " + stripped.slice(2, -2).trim());
            continue;
        }

        // Boolean mapping
        stripped = stripped.replace(/உண்மை/g, 'True').replace(/தவறு/g, 'False');

        // Strip types
        const prefixes = ['எண் ', 'தசமம் ', 'சரம் ', 'தர்க்கம் '];
        for (const pref of prefixes) {
            if (stripped.startsWith(pref)) {
                stripped = stripped.slice(pref.length);
                break;
            }
        }

        // Bilingual Keywords parsing
        // 1. For loop: சுழற்சி/for/loop i = start வரை/to end
        const forMatch = stripped.match(/^(சுழற்சி|for|loop)\s+(\w+)\s*=\s*([^\s]+)\s+(வரை|to)\s+(.+)$/i);
        if (forMatch) {
            const [, , varName, start, , end] = forMatch;
            stripped = `for ${varName} in range(${start}, ${end} + 1):`;
        }
        // 2. While loop: இருக்கும்வரை / while / loop-while
        else if (stripped.startsWith('இருக்கும்வரை') || stripped.toLowerCase().startsWith('while')) {
            let cond = '';
            if (stripped.startsWith('இருக்கும்வரை')) {
                cond = stripped.slice('இருக்கும்வரை'.length).trim();
            } else {
                cond = stripped.slice(5).trim();
            }
            stripped = `while ${cond}:`;
        }
        // 3. Conditionals: எனில் / if
        else if (stripped.startsWith('எனில்') || stripped.toLowerCase().startsWith('if')) {
            let cond = '';
            if (stripped.startsWith('எனில்')) {
                cond = stripped.slice('எனில்'.length).trim();
            } else {
                cond = stripped.slice(2).trim();
            }
            stripped = `if ${cond}:`;
        } else if (stripped.startsWith('இல்லையெனில் எனில்') || stripped.toLowerCase().startsWith('elif')) {
            let cond = '';
            if (stripped.startsWith('இல்லையெனில் எனில்')) {
                cond = stripped.slice('இல்லையெனில் எனில்'.length).trim();
            } else {
                cond = stripped.slice(4).trim();
            }
            stripped = `elif ${cond}:`;
        } else if (stripped.startsWith('இல்லையெனில்') || stripped.toLowerCase().startsWith('else')) {
            stripped = "else:";
        }
        // 4. Functions: செயல்பாடு / செயல் / def / fn
        else if (stripped.startsWith('செயல்பாடு') || stripped.startsWith('செயல்') || stripped.toLowerCase().startsWith('def') || stripped.toLowerCase().startsWith('fn')) {
            let funcPart = '';
            if (stripped.startsWith('செயல்பாடு')) {
                funcPart = stripped.slice('செயல்பாடு'.length).trim();
            } else if (stripped.startsWith('செயல்')) {
                funcPart = stripped.slice('செயல்'.length).trim();
            } else if (stripped.toLowerCase().startsWith('def')) {
                funcPart = stripped.slice(3).trim();
            } else {
                funcPart = stripped.slice(2).trim();
            }

            const funcMatch = funcPart.match(/^(\w+)\s*\((.*)\)$/);
            if (funcMatch) {
                const [, fname, paramsStr] = funcMatch;
                const params = paramsStr.split(',')
                    .map(p => p.trim())
                    .filter(Boolean)
                    .map(p => {
                        for (const pref of prefixes) {
                            if (p.startsWith(pref)) p = p.slice(pref.length);
                        }
                        return p;
                    });
                stripped = `def ${fname}(${params.join(', ')}):`;
            } else {
                stripped = `def ${funcPart}:`;
            }
        }
        // 5. Output: அச்சிடு / காட்டு / print / log
        else if (stripped.startsWith('அச்சிடு') || stripped.startsWith('காட்டு') || stripped.toLowerCase().startsWith('print') || stripped.toLowerCase().startsWith('log')) {
            let content = '';
            if (stripped.startsWith('அச்சிடு')) content = stripped.slice('அச்சிடு'.length).trim();
            else if (stripped.startsWith('காட்டு')) content = stripped.slice('காட்டு'.length).trim();
            else if (stripped.toLowerCase().startsWith('print')) content = stripped.slice(5).trim();
            else content = stripped.slice(3).trim();

            stripped = `print${content}`;
        }
        // 6. Return: திருப்பு / return
        else if (stripped.startsWith('திருப்பு') || stripped.toLowerCase().startsWith('return')) {
            let val = '';
            if (stripped.startsWith('திருப்பு')) val = stripped.slice('திருப்பு'.length).trim();
            else val = stripped.slice(6).trim();
            stripped = `return ${val}`;
        }
        // 7. Class definition
        else if (stripped.startsWith('வகுப்பு') || stripped.toLowerCase().startsWith('class')) {
            let cname = '';
            if (stripped.startsWith('வகுப்பு')) cname = stripped.slice('வகுப்பு'.length).trim();
            else cname = stripped.slice(5).trim();
            stripped = `class ${cname}:`;
        } else if (stripped.startsWith('நிறுத்து') || stripped.toLowerCase() === 'break') {
            stripped = "break";
        } else if (stripped.startsWith('தொடரு') || stripped.toLowerCase() === 'continue') {
            stripped = "continue";
        }

        pyLines.push("    ".repeat(indentLevel) + stripped);
    }

    return pyLines.join('\n');
}

export function transpilePythonToTamil(pyCode) {
    const lines = pyCode.split('\n');
    const tamilLines = [];
    let indentLevel = 0;
    const declaredVars = new Set();

    const getIndent = () => "    ".repeat(indentLevel);

    for (let line of lines) {
        let stripped = line.trim();
        if (!stripped) {
            tamilLines.push("");
            continue;
        }

        // Indentation tracking (closing bracket simulation)
        // Basic regex compilation for python constructs
        if (stripped.startsWith('#')) {
            tamilLines.push(getIndent() + "// " + stripped.slice(1).trim());
            continue;
        }

        // Boolean values
        let cleanLine = stripped.replace(/\bTrue\b/g, 'உண்மை').replace(/\bFalse\b/g, 'தவறு');

        // Assign targets
        if (cleanLine.includes('=')) {
            const parts = cleanLine.split('=');
            const target = parts[0].trim();
            const val = parts.slice(1).join('=').trim();

            // Check if assignment or comparison
            if (cleanLine.includes('==') || cleanLine.includes('+=') || cleanLine.includes('-=')) {
                // Handle augmented assignments
                if (cleanLine.includes('+=')) {
                    const varName = cleanLine.split('+=')[0].trim();
                    const right = cleanLine.split('+=')[1].trim();
                    tamilLines.push(`${getIndent()}${varName} = ${varName} + ${right}`);
                    continue;
                } else if (cleanLine.includes('-=')) {
                    const varName = cleanLine.split('-=')[0].trim();
                    const right = cleanLine.split('--')[1].trim();
                    tamilLines.push(`${getIndent()}${varName} = ${varName} - ${right}`);
                    continue;
                }
            } else {
                const isNamePattern = /^[a-zA-Z_]\w*$/.test(target);
                if (isNamePattern && !declaredVars.has(target)) {
                    declaredVars.add(target);
                    let varType = "எண்";
                    if (val.startsWith('"') || val.startsWith("'")) {
                        varType = "சரம்";
                    } else if (val.includes('.') && !isNaN(parseFloat(val))) {
                        varType = "தசமம்";
                    } else if (val === 'உண்மை' || val === 'தவறு') {
                        varType = "தர்க்கம்";
                    }
                    tamilLines.push(`${getIndent()}${varType} ${target} = ${val}`);
                    continue;
                } else {
                    tamilLines.push(`${getIndent()}${target} = ${val}`);
                    continue;
                }
            }
        }

        // Function print call
        if (cleanLine.startsWith('print(')) {
            const match = cleanLine.match(/^print\((.*)\)$/);
            if (match) {
                tamilLines.push(`${getIndent()}அச்சிடு(${match[1]})`);
                continue;
            }
        }

        // For loop
        const forMatch = cleanLine.match(/^for\s+(\w+)\s+in\s+range\((.*)\):$/);
        if (forMatch) {
            const varName = forMatch[1];
            const rangeArgs = forMatch[2].split(',').map(x => x.trim());
            let start = "0";
            let end = "10";
            if (rangeArgs.length === 1) {
                end = isNaN(parseInt(rangeArgs[0])) ? `${rangeArgs[0]} - 1` : String(parseInt(rangeArgs[0]) - 1);
            } else if (rangeArgs.length >= 2) {
                start = rangeArgs[0];
                end = isNaN(parseInt(rangeArgs[1])) ? `${rangeArgs[1]} - 1` : String(parseInt(rangeArgs[1]) - 1);
            }
            tamilLines.push(`${getIndent()}சுழற்சி ${varName} = ${start} வரை ${end}`);
            tamilLines.push(`${getIndent()}{`);
            indentLevel++;
            continue;
        }

        // While loop
        const whileMatch = cleanLine.match(/^while\s+(.*):$/);
        if (whileMatch) {
            tamilLines.push(`${getIndent()}இருக்கும்வரை (${whileMatch[1].trim()})`);
            tamilLines.push(`${getIndent()}{`);
            indentLevel++;
            continue;
        }

        // If / Elif / Else
        const ifMatch = cleanLine.match(/^if\s+(.*):$/);
        if (ifMatch) {
            tamilLines.push(`${getIndent()}எனில் (${ifMatch[1].trim()})`);
            tamilLines.push(`${getIndent()}{`);
            indentLevel++;
            continue;
        }
        const elifMatch = cleanLine.match(/^elif\s+(.*):$/);
        if (elifMatch) {
            // close previous block
            indentLevel = Math.max(0, indentLevel - 1);
            tamilLines.push(`${getIndent()}}`);
            tamilLines.push(`${getIndent()}இல்லையெனில் எனில் (${elifMatch[1].trim()})`);
            tamilLines.push(`${getIndent()}{`);
            indentLevel++;
            continue;
        }
        if (cleanLine === 'else:') {
            indentLevel = Math.max(0, indentLevel - 1);
            tamilLines.push(`${getIndent()}}`);
            tamilLines.push(`${getIndent()}இல்லையெனில்`);
            tamilLines.push(`${getIndent()}{`);
            indentLevel++;
            continue;
        }

        // Function definition
        const defMatch = cleanLine.match(/^def\s+(\w+)\s*\((.*)\):$/);
        if (defMatch) {
            const fname = defMatch[1];
            const params = defMatch[2].split(',').map(p => p.trim()).filter(Boolean).map(p => `எண் ${p}`);
            tamilLines.push(`${getIndent()}செயல்பாடு ${fname}(${params.join(', ')})`);
            tamilLines.push(`${getIndent()}{`);
            indentLevel++;
            continue;
        }

        // Return statement
        if (cleanLine.startsWith('return ')) {
            tamilLines.push(`${getIndent()}திருப்பு ${cleanLine.slice(7).trim()}`);
            continue;
        }
        if (cleanLine === 'return') {
            tamilLines.push(`${getIndent()}திருப்பு`);
            continue;
        }

        // End of blocks fallback (Python doesn't have brackets, so we check indentation of next line if possible.
        // Since we map line-by-line, we just append cleaned statements.)
        tamilLines.push(getIndent() + cleanLine);
    }

    // Close remaining curly braces
    while (indentLevel > 0) {
        indentLevel--;
        tamilLines.push(getIndent() + "}");
    }

    return tamilLines.join('\n');
}

// Helper to detect requested target language of instruction
export function detectTargetLanguage(instruction) {
    const instLower = instruction.toLowerCase();

    // Check Hindi Devanagari script or explicit request
    const hasHindiScript = /[\u0900-\u097F]/.test(instruction);
    if (hasHindiScript || instLower.includes('hindi') || instLower.includes('हिंदी') || instLower.includes('हिन्दी')) {
        return 'hindi';
    }

    // Check English explicit request
    if (instLower.includes('english') || instLower.includes('अंग्रेजी') || instLower.includes('ஆங்கிலம்')) {
        return 'english';
    }

    // Default to Tamil if Tamil script or specified, otherwise default to English if plain English query
    const hasTamilScript = /[\u0B80-\u0BFF]/.test(instruction);
    if (hasTamilScript || instLower.includes('tamil') || instLower.includes('தமிழ்')) {
        return 'tamil';
    }

    // Default fallback to English for plain English queries
    return 'english';
}

export function determineMatchedKey(code) {
    if (code.includes("இரட்டை சுழற்சி") || code.includes("दोहरा चक्र") || code.includes("nested loop")) return "nested_loop";
    if (code.includes("இருக்கும்வரை") || code.includes("जबतक") || code.includes("while")) return "while_loop";
    if (code.includes("சுழற்சி") || code.includes("ஒவ்வொரு") || code.includes("प्रत्येक") || code.includes("for")) return "for_loop";
    if (code.includes("செயல்பாடு") || code.includes("कार्य") || code.includes("def ") || code.includes("fn ")) return "function";
    if (code.includes("class") || code.includes("வகுப்பு") || code.includes("वर्ग")) return "class";
    if (code.includes("என்றால்") || code.includes("எனில்") || code.includes("यदि") || code.includes("अगर") || code.includes("if ")) return "if_else";
    return "variable";
}

// Deprecated fallback alias
export function determineMatchedKeyFromTamil(tamilCode) {
    return determineMatchedKey(tamilCode);
}

export function getExplanation(matchedKey, lang, context = null) {
    const explanations = {
        english: {
            for_loop: "This is a For Loop. It repeats execution of a block of code for numbers in the given range.",
            while_loop: "This is a While Loop. It repeats execution as long as the given condition remains true.",
            if_else: "This is a conditional If/Else statement. It checks a condition to decide which branch of code to execute.",
            function: "This is a Function. It defines a reusable block of code.",
            class: "This is a Class. It forms the blueprint for object-oriented structures.",
            variable: "This is a Variable Declaration. It reserves memory space to store value data.",
            nested_loop: "This is a Nested Loop. It places a loop inside another loop body.",
            python_code: "The provided Python code has been translated to TEN syntax.",
            tamil_code: "The provided TEN code has been translated to executable Python code."
        },
        tamil: {
            for_loop: "இது ஒரு சுழற்சி முறை (For Loop) ஆகும். இது கொடுக்கப்பட்ட தொடக்க மதிப்பு முதல் இறுதி மதிப்பு வரை குறியீட்டை மீண்டும் மீண்டும் இயக்கும்.",
            while_loop: "இது ஒரு இருக்கும்வரை சுழற்சி முறை (While Loop) ஆகும். இந்த சுழற்சி கொடுக்கப்பட்ட நிபந்தனை உண்மையாக இருக்கும் வரை மீண்டும் மீண்டும் குறியீட்டை இயக்கும்.",
            if_else: "இது ஒரு நிபந்தனை கூற்று (If/Else) ஆகும். கொடுக்கப்பட்ட நிபந்தனை உண்மையாக இருந்தால் ஒரு தொகுதியையும், தவறாக இருந்தால் மற்றொரு தொகுதியையும் இயக்கும்.",
            function: "இது ஒரு செயல்பாடு (Function) ஆகும். இது மீண்டும் பயன்படுத்தக்கூடிய ஒரு குறியீட்டு தொகுதியாகும்.",
            class: "இது ஒரு வகுப்பு (Class) ஆகும். இது பொருள்களை (Objects) உருவாக்குவதற்கான வரையறுக்கப்பட்ட அமைப்பாகும்.",
            variable: "இது ஒரு மாறி அறிவிப்பு (Variable Declaration) ஆகும். இது தரவுகளை நினைவகத்தில் சேமிக்கப் பயன்படுகிறது.",
            nested_loop: "இது ஒரு இரட்டைச் சுழற்சி (Nested Loop) ஆகும். இது ஒரு சுழற்சிக்குள்ளே மற்றொரு சுழற்சியை இயக்கும் அமைப்பாகும்.",
            python_code: "வழங்கப்பட்ட பைதான் (Python) குறியீடு தமிழ் நிரலாக்க மொழிக்கு மொழிபெயர்க்கப்பட்டுள்ளது.",
            tamil_code: "வழங்கப்பட்ட தமிழ் நிரலாக்க மொழிக் குறியீடு பைதான் (Python) மொழிக்கு மொழிபெயர்க்கப்பட்டுள்ளது."
        },
        hindi: {
            for_loop: "यह एक प्रत्येक चक्र (For Loop) है। यह दिए गए अनुक्रम सीमा तक कोड ब्लॉक को बार-बार चलाता है।",
            while_loop: "यह एक 'जबतक' लूप (While Loop) है। यह तब तक कोड चलाता है जब तक दी गई शर्त सही रहती है।",
            if_else: "यह एक शर्त जांच कथन (If/Else) है। यह शर्त सही होने पर एक भाग और गलत होने पर दूसरे भाग को निष्पादित करता है।",
            function: "यह एक कार्य (Function) है। यह पुन: प्रयोज्य कोड ब्लॉक की परिभाषा है।",
            class: "यह एक वर्ग (Class) है। यह ऑब्जेक्ट-ओरिएंटेड प्रोग्रामिंग के ढांचे को परिभाषित करता है।",
            variable: "यह एक मान घोषणा (Variable Declaration) है। यह कंप्यूटर मेमोरी में जानकारी संग्रहीत करता है।",
            nested_loop: "यह एक दोहरा चक्र (Nested Loop) है। यह एक लूप के अंदर दूसरा लूप चलाता है।",
            python_code: "प्रदान किए गए पायथन (Python) कोड को टेन (TEN) प्रोग्रामिंग भाषा में अनुवादित किया गया है।",
            tamil_code: "प्रदान किए गए टेन (TEN) कोड को पायथन (Python) भाषा में अनुवादित किया गया है।"
        }
    };

    const strings = explanations[lang] || explanations['tamil'];
    let desc = strings[matchedKey] || (lang === 'hindi' ? "सफलतापूर्वक टेन (TEN) कोड उत्पन्न किया गया।" : (lang === 'english' ? "Successfully generated TEN code." : "தமிழ் நிரலாக்க மொழியில் வெற்றிகரமாக குறியீடு உருவாக்கப்பட்டுள்ளது."));

    if (context) {
        if (matchedKey === 'variable' && context.name && context.vType) {
            const cleanType = context.vType.trim();
            if (lang === 'hindi') {
                desc += ` यहाँ, '${context.name}' नाम से एक वेरिएबल (मान) बनाया गया है और उसमें मान संग्रहीत किया गया है।`;
            } else if (lang === 'english') {
                desc += ` Here, a variable named '${context.name}' has been created and initialized with the value.`;
            } else {
                const typeMap = {
                    "எண்": "முழு எண் (int)", "தசமம்": "தசம எண் (float)", "சரம்": "சரம் (string)", "தர்க்கம்": "தர்க்க மதிப்பு (boolean)",
                    "எண் ": "முழு எண் (int)", "தசமம் ": "தசம எண் (float)", "சரம் ": "சரம் (string)", "தர்க்கம் ": "தர்க்க மதிப்பு (boolean)"
                };
                const typeDesc = typeMap[cleanType] || cleanType;
                desc += ` இங்கே, '${context.name}' என்ற பெயரில் ${typeDesc} மாறி உருவாக்கப்பட்டு அதற்கு மதிப்பு ஒதுக்கப்பட்டுள்ளது.`;
            }
        } else if (matchedKey === 'function' && context.fname) {
            if (lang === 'hindi') {
                desc += ` यहाँ, '${context.fname}' नाम से एक नया कार्य (Function) परिभाषित किया गया है।`;
            } else if (lang === 'english') {
                desc += ` Here, a new function named '${context.fname}' has been defined.`;
            } else {
                desc += ` இங்கே, '${context.fname}' என்ற பெயரில் புதிய செயல்பாடு வரையறுக்கப்பட்டுள்ளது.`;
            }
        } else if (matchedKey === 'class' && context.cname) {
            if (lang === 'hindi') {
                desc += ` यहाँ, '${context.cname}' नाम से एक नया वर्ग (Class) बनाया गया है।`;
            } else if (lang === 'english') {
                desc += ` Here, a new class named '${context.cname}' has been defined.`;
            } else {
                desc += ` இங்கே, '${context.cname}' என்ற பெயரில் புதிய வகுப்பு உருவாக்கப்பட்டுள்ளது.`;
            }
        }
    }

    return desc;
}

// Deprecated fallback alias
export function getTamilExplanation(matchedKey, context = null) {
    return getExplanation(matchedKey, 'tamil', context);
}

export function checkConversationalResponse(instruction) {
    const prompt = instruction.toLowerCase().trim();
    const targetLang = detectTargetLanguage(instruction);

    // Greetings
    const greetings = ["hi", "hello", "hey", "hola", "வணக்கம்", "நலம்", "நலமா", "hii", "hiii", "welcome", "नमस्ते", "हेलो", "नमस्कार"];
    if (greetings.includes(prompt) || greetings.some(g => prompt === g) || ["hi ", "hello ", "hey ", "hii "].some(pref => prompt.startsWith(pref))) {
        if (targetLang === 'hindi') {
            return "नमस्ते! मैं टेन (TEN) प्रोग्रामिंग भाषा के लिए आपका सहायक (Arivu AI) हूँ। मैं आपके लिए कोड बनाने या उनके संचालन को समझाने के लिए तैयार हूँ। उदाहरण के लिए, 'एक लूप बनाएं' या 'मान x = 10' लिखकर पूछें।";
        } else if (targetLang === 'english') {
            return "Hello! I am Arivu, your Assistant for TEN. I am ready to help you write TEN code or explain concepts. For example, try typing 'create a for loop' or 'declare x = 10'.";
        } else {
            return "வணக்கம்! நான் தமிழ் நிரலாக்க மொழி உதவி மைய மின்-உதவியாளர் (Arivu). உங்களுக்கு தமிழ் நிரலாக்க குறியீடுகளை உருவாக்க அல்லது அதன் செயல்பாடுகளைப் பற்றி விளக்க நான் தயாராக உள்ளேன். உதாரணமாக, 'ஒரு சுழற்சி உருவாக்கு' அல்லது 'create a variable' என தட்டச்சு செய்து கேட்கலாம்.";
        }
    }

    // Who are you
    if (["who are you", "what is this", "உன் பெயர்", "யார் நீ", "यह क्या है", "तुम कौन हो", "आपका नाम"].some(k => prompt.includes(k))) {
        if (targetLang === 'hindi') {
            return "मैं टेन (TEN) मूल प्रोग्रामिंग भाषा का सहायक (Arivu AI) हूँ। यह परियोजना हिंदी/तमिल जैसी मूल भाषा में कोडिंग को बढ़ावा देती है और उसे पायथन में बदलती है।";
        } else if (targetLang === 'english') {
            return "I am Arivu AI, your assistant for TEN. This project enables writing code in native languages (Tamil/Hindi) and compiles or translates them to Python.";
        } else {
            return "நான் தமிழ் நேட்டிவ் நிரலாக்க மொழிக்கான மின்-உதவியாளர் (Arivu AI). இந்தத் திட்டம் தமிழ் மொழி சார்ந்த நிரலாக்கக் குறியீடுகளை உருவாக்கவும், அவற்றை பைதான் வடிவில் மொழிபெயர்க்கவும், அதேபோல் பைதான் குறியீடுகளைத் தமிழாக்கிக் காட்டவும் வடிவமைக்கப்பட்டுள்ளது.";
        }
    }

    // Help
    if (["help", "info", "உதவி", "வழிமுறைகள்", "मदद", "सहायता"].includes(prompt)) {
        if (targetLang === 'hindi') {
            return `सहायता निर्देश (Help Guide):\n\n1. **वेरिएबल घोषणा:** 'मान आयु = 25' या 'create an integer variable call age with value 25'.\n2. **प्रत्येक चक्र (For loop):** 'प्रत्येक i में 0..10' या 'for loop from 0 to 10'.\n3. **जबतक चक्र (While loop):** 'जबतक सूचक < 5' या 'while loop'.\n4. **शर्त (If else):** 'यदि आयु > 18' या 'if else statement'.\n5. **वर्ग (Class):** 'वर्ग छात्र' या 'class Student'.\n6. **कार्य (Function):** 'कार्य नमस्कार' या 'define a function hello'.\n\nआप हिंदी, अंग्रेजी या तमिल में पूछ सकते हैं!`;
        } else if (targetLang === 'english') {
            return `Help Guide:\n\n1. **Variables:** 'let age = 25' or 'create an integer variable call age with value 25'.\n2. **For loop:** 'for loop from 0 to 10' or 'each loop'.\n3. **While loop:** 'while count < 5'.\n4. **If else:** 'if age > 18'.\n5. **Class:** 'class Student'.\n6. **Function:** 'function hello()'.\n\nYou can ask questions in English, Hindi, or Tamil!`;
        } else {
            return `உதவி குறிப்புகள்:\n\n1. **ஒற்றை மாறி:** 'எண் வயது = 25' அல்லது 'create an integer variable call age with value 25'.\n2. **சுழற்சி (For loop):** 'ஒரு சுழற்சி' அல்லது 'for loop from 0 to 10'.\n3. **இருக்கும்வரை சுழற்சி (While loop):** 'இருக்கும்வரை எண்ணிக்கை < 5' அல்லது 'while loop'.\n4. **நிபந்தனை (If else):** 'என்றால் வயது > 18' அல்லது 'if else statement'.\n5. **வகுப்பு (Class):** 'வகுப்பு மனிதன்' அல்லது 'class Student'.\n6. **செயல்பாடு (Function):** 'செயல்பாடு வணக்கம்' அல்லது 'define a function hello'.\n\nநீங்கள் ஆங்கிலம், தமிழ் அல்லது இந்தி மொழிகளில் கேட்கலாம்!`;
        }
    }

    // How are you
    if (["how are you", "how are u", "नलेमा", "कैसे हो", "आप कैसे हैं", "எப்படி இருக்கிறீர்கள்", "எப்படி இருக்கீங்க", "நலமா"].some(h => prompt.includes(h))) {
        if (targetLang === 'hindi') {
            return "मैं बहुत बढ़िया हूँ, धन्यवाद! मैं आपके लिए टेन (TEN) प्रोग्रामिंग कोड बनाने के लिए तैयार हूँ। आपको क्या मदद चाहिए?";
        } else if (targetLang === 'english') {
            return "I am doing great, thank you! Ready to assist you with TEN programming. What do you need help with?";
        } else {
            return "நான் நன்றாக இருக்கிறேன், நன்றி! உங்களுக்கு தேவையான தமிழ் நிரலாக்கக் குறியீடுகளை உருவாக்க நான் தயாராக உள்ளேன். உங்களுக்கு என்ன உதவி வேண்டும்?";
        }
    }

    // Gratitude
    if (["thanks", "thank you", "thank", "நன்றி", "மிக்க நன்றி", "धन्यवाद", "शुक्रिया"].some(t => prompt.includes(t))) {
        if (targetLang === 'hindi') {
            return "मदद करने में खुशी हुई! क्या आपके पास कोई अन्य प्रश्न या कोड आवश्यकता है?";
        } else if (targetLang === 'english') {
            return "Glad I could help! Let me know if you need any other TEN code or assistance.";
        } else {
            return "உங்களுக்கு உதவியதில் மகிழ்ச்சி! வேறு ஏதேனும் சந்தேகம் அல்லது நிரலாக்க உதவி தேவையா?";
        }
    }

    // Concept questions - variable
    if (["variable", "variables", "மாறி", "மாறிகள்", "चर", "वेरिएबल"].includes(prompt) || ["what is variable", "what is a variable", "vairable", "மாறி என்றால் என்ன", "वेरिएबल क्या है", "चर क्या है"].some(k => prompt.includes(k))) {
        if (targetLang === 'hindi') {
            return `**वेरिएबल (Variable/मान):**\n\nवेरिएबल मेमोरी में डेटा को अस्थायी रूप से सहेजने का एक नाम है। टेन (TEN) भाषा में हम निम्न श्रेणियों का उपयोग करते हैं:\n- **मान (Let/Const):** वेरिएबल घोषित करने के लिए (ए.गा: \`मान आयु = 25\`)\n- **संख्या / शब्द / सत्य-असत्य** का उपयोग डेटा प्रकारों के रूप में किया जाता है।`;
        } else if (targetLang === 'english') {
            return `**Variable:**\n\nA variable is a stored location in memory. In TEN, variables are declared using the \`let\` or \`const\` keyword (e.g. \`let age = 25;\`).`;
        } else {
            return `**மாறி (Variable):**\n\nமாறி என்பது தரவுகளை நினைவகத்தில் தற்காலிகமாகச் சேமிக்கப் பயன்படுத்தப்படும் பெயர் ஆகும். தமிழ் நிரலாக்க மொழியில் நாம் \`மாறி\` அல்லது \`மதிப்பு\` போன்ற கட்டளைகளை மாறிகளுக்குப் பயன்படுத்துகிறோம்.`;
        }
    }

    // Concept questions - loop
    if (["loop", "loops", "சுழற்சி", "மடக்கு", "लूप", "चक्र"].includes(prompt) || ["what is loop", "what is a loop", "சுழற்சி என்றால் என்ன", "लूप क्या है", "चक्र क्या है"].some(k => prompt.includes(k))) {
        if (targetLang === 'hindi') {
            return `**लूप (Loop):**\n\nकुछ कथनों को बार-बार चलाने के लिए लूप का उपयोग किया जाता है।\n- **प्रत्येक (For Loop):** दी गई सीमा तक चलने के लिए (ए.गा: \`प्रत्येक i में 0..10\`)\n- **जबतक (While Loop):** शर्त पूरी होने तक चलने के लिए (ए.गा: \`जबतक (सूचक < 5)\`)`;
        } else if (targetLang === 'english') {
            return `**Loop:**\n\nLoops iterate running blocks of code:\n- **For Loop:** runs a given range (e.g., \`for i in 0..10 { }\`)\n- **While Loop:** runs as long as condition is true (e.g., \`while (count < 5) { }\`)`;
        } else {
            return `**சுழற்சி (Loop):**\n\nகுறிப்பிட்ட சில கட்டளைகளை மீண்டும் மீண்டும் குறிப்பிட்ட எண்ணிக்கையிலோ அல்லது நிபந்தனை முடியும் வரையிலோ இயக்கச் சுழற்சிகள் பயன்படுகின்றன.`;
        }
    }

    // Code word check fallback - Hindi and English keywords
    const codeKeywords = [
        "write", "create", "make", "declare", "define", "initialize", "set", "for", "while", "loop",
        "if", "else", "function", "func", "class", "print", "array", "variable", "int", "float", "string", "bool",
        "உருவாக்கு", "அறிவி", "செயல்பாடு", "சுழற்சி", "இருக்கும்வரை", "என்றா", "வகுப்பு", "அச்சிடு",
        "लूप", "बनाएं", "बनाओ", "कार्य", "समारोह", "यदि", "अगर", "अन्यथा", "जबतक", "लौटाएं", "छापें", "प्रत्येक", "मान"
    ];
    const hasCodeKeywords = codeKeywords.some(kw => prompt.includes(kw));
    if (!hasCodeKeywords) {
        if (targetLang === 'hindi') {
            return "क्षमा करें, मैं आपके निर्देश को समझ नहीं सका। मैं टेन (TEN) प्रोग्रामिंग भाषा के लिए आपका कोड सहायक (Arivu AI) हूँ। कृपया वेरिएबल, लूप, या फ़ंक्शन आदि बनाने के बारे में पूछें।";
        } else if (targetLang === 'english') {
            return "Sorry, I could not understand that instruction. I am your TEN programming assistant (Arivu AI). Please ask me to create variables, loops, functions, or conditionals.";
        } else {
            return "மன்னிக்கவும், நீங்கள் குறிப்பிட்ட கட்டளையை என்னால் புரிந்து கொள்ள முடியவில்லை. நான் தமிழ் நிரலாக்கக் குறியீடுகளை உருவாக்கவோ அல்லது அதன் பயன்பாட்டை விளக்கவோ உதவும் ஒரு மின்-உதவியாளர் (Arivu AI).";
        }
    }

    return null;
}

// ─────────────────────────────────────────────────────────────
// COMPOUND CONSTRUCT DETECTION ENGINE
// ─────────────────────────────────────────────────────────────

// All recognisable constructs with their trigger keywords
const CONSTRUCT_SIGNATURES = {
    while_loop: { en: ['while', 'while loop', 'while loop with'], ta: ['இருக்கும்வரை'], hi: ['जबतक', 'जब तक'], label: 'While Loop (இருக்கும்வரை / जबतक)', priority: 1 },
    for_loop: { en: ['for', 'for loop', 'for loop from'], ta: ['சுழற்சி', 'மடக்கு', 'ஒவ்வொரு'], hi: ['प्रत्येक', 'लूप', 'चक्र'], label: 'For Loop (சுழற்சி / प्रत्येक)', priority: 2 },
    nested_loop: { en: ['nested', 'nested loop', 'outer', 'inner'], ta: ['இரட்டை சுழற்சி'], hi: ['दोहरा चक्र', 'दोहरा लूप'], label: 'Nested Loop (இரட்டை சுழற்சி / दोहरा चक्र)', priority: 2 },
    if_else: { en: ['if', 'if else', 'condition', 'conditional', 'check', 'else'], ta: ['எனில்', 'என்றால்', 'இல்லையெனில்', 'நிபந்தனை'], hi: ['यदि', 'अगर', 'अन्यथा', 'शर्त'], label: 'If/Else (நிபந்நனை / यदि-अन्यथा)', priority: 3 },
    function: { en: ['function', 'func', 'method', 'define', 'def'], ta: ['செயல்பாடு', 'செயல்'], hi: ['कार्य', 'समारोह'], label: 'Function (செயல்பாடு / कार्य)', priority: 4 },
    class: { en: ['class', 'object', 'oop'], ta: ['வகுப்பு'], hi: ['वर्ग', 'क्लास'], label: 'Class (வகுப்பு / वर्ग)', priority: 5 },
    variable: { en: ['variable', 'var', 'declare', 'int', 'string', 'float', 'bool', 'initialize'], ta: ['மாறி', 'எண்', 'சரம்', 'தசமம்', 'தர்க்கம்', 'மதிப்பு'], hi: ['चर', 'मान', 'मानें', 'संख्या'], label: 'Variable (மாறி / मान)', priority: 6 },
};

// Returns ordered list of detected construct names for a given instruction
function detectConstructs(instruction) {
    const lower = instruction.toLowerCase();
    const found = [];

    for (const [key, sig] of Object.entries(CONSTRUCT_SIGNATURES)) {
        const matchEn = sig.en.some(kw => lower.includes(kw));
        const matchTa = sig.ta.some(kw => instruction.includes(kw));
        const matchHi = sig.hi ? sig.hi.some(kw => instruction.includes(kw)) : false;
        if (matchEn || matchTa || matchHi) {
            found.push({ key, ...sig });
        }
    }

    // Deduplicate nested/for (nested implies for)
    const hasNested = found.some(f => f.key === 'nested_loop');
    const filtered = found.filter(f => !(hasNested && f.key === 'for_loop'));

    // Sort by priority (outer constructs first, variables last)
    return filtered.sort((a, b) => a.priority - b.priority);
}

// Code generators for each construct type (inner-body injectable)
function generateConstructCode(key, lang = 'english', inner = '') {
    const ind = '    ';
    if (!inner) {
        if (lang === 'hindi') {
            inner = 'छापें("अंदर")';
        } else if (lang === 'tamil') {
            inner = 'அச்சிடு("உள்ளே")';
        } else {
            inner = 'print("inside")';
        }
    }

    switch (key) {
        case 'while_loop':
            if (lang === 'hindi') {
                return {
                    tamil: `// जबतक चक्र (While loop)\nमान सूचक = 0\nजबतक (सूचक < 5)\n{\n${inner.split('\n').map(l => ind + l).join('\n')}\n    सूचक = सूचक + 1\n}`,
                    python: `# While loop\nसूचक = 0\nwhile (सूचक < 5):\n${inner.split('\n').map(l => '    ' + l).join('\n')}\n    सूचक = सूचक + 1`,
                };
            } else if (lang === 'english') {
                return {
                    tamil: `// While loop\nlet count = 0\nwhile (count < 5)\n{\n${inner.split('\n').map(l => ind + l).join('\n')}\n    count = count + 1\n}`,
                    python: `# While loop\ncount = 0\nwhile (count < 5):\n${inner.split('\n').map(l => '    ' + l).join('\n')}\n    count = count + 1`,
                };
            } else {
                return {
                    tamil: `// இருக்கும்வரை சுழற்சி (While loop)\nஎண் எண்ணிக்கை = 0\nஇருக்கும்வரை (எண்ணிக்கை < 5)\n{\n${inner.split('\n').map(l => ind + l).join('\n')}\n    எண்ணிக்கை = எண்ணிக்கை + 1\n}`,
                    python: `# While loop\nஎண்ணிக்கை = 0\nwhile (எண்ணிக்கை < 5):\n${inner.split('\n').map(l => '    ' + l).join('\n')}\n    எண்ணிக்கை = எண்ணிக்கை + 1`,
                };
            }
        case 'for_loop':
            if (lang === 'hindi') {
                return {
                    tamil: `// प्रत्येक चक्र (For loop)\nप्रत्येक i में 0..10\n{\n${inner.split('\n').map(l => ind + l).join('\n')}\n}`,
                    python: `# For loop\nfor i in range(0, 11):\n${inner.split('\n').map(l => '    ' + l).join('\n')}`,
                };
            } else if (lang === 'english') {
                return {
                    tamil: `// For loop\nfor i in 0..10\n{\n${inner.split('\n').map(l => ind + l).join('\n')}\n}`,
                    python: `# For loop\nfor i in range(0, 11):\n${inner.split('\n').map(l => '    ' + l).join('\n')}`,
                };
            } else {
                return {
                    tamil: `// சுழற்சி முறை (For loop)\nஒவ்வொரு i இல் 0..10\n{\n${inner.split('\n').map(l => ind + l).join('\n')}\n}`,
                    python: `# For loop\nfor i in range(0, 11):\n${inner.split('\n').map(l => '    ' + l).join('\n')}`,
                };
            }
        case 'nested_loop':
            if (lang === 'hindi') {
                return {
                    tamil: `// दोहरा चक्र (Nested loop)\nप्रत्येक i में 0..5\n{\n    प्रत्येक j में 0..5\n    {\n${inner.split('\n').map(l => '        ' + l).join('\n')}\n    }\n}`,
                    python: `# Nested loop\nfor i in range(0, 6):\n    for j in range(0, 6):\n${inner.split('\n').map(l => '        ' + l).join('\n')}`,
                };
            } else if (lang === 'english') {
                return {
                    tamil: `// Nested loop\nfor i in 0..5\n{\n    for j in 0..5\n    {\n${inner.split('\n').map(l => '        ' + l).join('\n')}\n    }\n}`,
                    python: `# Nested loop\nfor i in range(0, 6):\n    for j in range(0, 6):\n${inner.split('\n').map(l => '        ' + l).join('\n')}`,
                };
            } else {
                return {
                    tamil: `// இரட்டை சுழற்சி (Nested loop)\nஒவ்வொரு i இல் 0..5\n{\n    ஒவ்வொரு j இல் 0..5\n    {\n${inner.split('\n').map(l => '        ' + l).join('\n')}\n    }\n}`,
                    python: `# Nested loop\nfor i in range(0, 6):\n    for j in range(0, 6):\n${inner.split('\n').map(l => '        ' + l).join('\n')}`,
                };
            }
        case 'if_else':
            if (lang === 'hindi') {
                return {
                    tamil: `// शर्त (If/Else)\nयदि (i % 2 == 0)\n{\n    छापें("सम")\n}\nअन्यथा\n{\n    छापें("विषम")\n}`,
                    python: `# If/Else condition\nif (i % 2 == 0):\n    print("सम")\nelse:\n    print("विषम")`,
                };
            } else if (lang === 'english') {
                return {
                    tamil: `// Condition (If/Else)\nif (i % 2 == 0)\n{\n    print("even")\n}\nelse\n{\n    print("odd")\n}`,
                    python: `# If/Else condition\nif (i % 2 == 0):\n    print("even")\nelse:\n    print("odd")`,
                };
            } else {
                return {
                    tamil: `// நிபந்தனை (If/Else)\nஎன்றால் (i % 2 == 0)\n{\n    அச்சிடு("இரட்டை")\n}\nஇல்லையெனில்\n{\n    அச்சிடு("ஒற்றை")\n}`,
                    python: `# If/Else condition\nif (i % 2 == 0):\n    print("இரட்டை")\nelse:\n    print("ஒற்றை")`,
                };
            }
        case 'function':
            if (lang === 'hindi') {
                return {
                    tamil: `// कार्य (Function)\nकार्य चलाएं()\n{\n${inner.split('\n').map(l => ind + l).join('\n')}\n}\nचलाएं()`,
                    python: `# Function\ndef चलाएं():\n${inner.split('\n').map(l => '    ' + l).join('\n')}\nचलाएं()`,
                };
            } else if (lang === 'english') {
                return {
                    tamil: `// Function\nfunction run()\n{\n${inner.split('\n').map(l => ind + l).join('\n')}\n}\nrun()`,
                    python: `# Function\ndef run():\n${inner.split('\n').map(l => '    ' + l).join('\n')}\nrun()`,
                };
            } else {
                return {
                    tamil: `// செயல்பாடு (Function)\nசெயல்பாடு இயக்கு()\n{\n${inner.split('\n').map(l => ind + l).join('\n')}\n}\nஇயக்கு()`,
                    python: `# Function\ndef இயக்கு():\n${inner.split('\n').map(l => '    ' + l).join('\n')}\nஇயக்கு()`,
                };
            }
        case 'class':
            if (lang === 'hindi') {
                return {
                    tamil: `// वर्ग (Class)\nवर्ग नमूना\n{\n    मान मान_डेटा = 0\n${inner.split('\n').map(l => ind + l).join('\n')}\n}`,
                    python: `# Class\nclass नमूना:\n    मान_डेटा = 0\n${inner.split('\n').map(l => '    ' + l).join('\n')}`,
                };
            } else if (lang === 'english') {
                return {
                    tamil: `// Class\nclass Sample\n{\n    let value = 0\n${inner.split('\n').map(l => ind + l).join('\n')}\n}`,
                    python: `# Class\nclass Sample:\n    value = 0\n${inner.split('\n').map(l => '    ' + l).join('\n')}`,
                };
            } else {
                return {
                    tamil: `// வகுப்பு (Class)\nவகுப்பு எடுத்துக்காட்டு\n{\n    எண் மதிப்பு = 0\n${inner.split('\n').map(l => ind + l).join('\n')}\n}`,
                    python: `# Class\nclass எடுத்துக்காட்டு:\n    மதிப்பு = 0\n${inner.split('\n').map(l => '    ' + l).join('\n')}`,
                };
            }
        case 'variable':
            if (lang === 'hindi') {
                return {
                    tamil: `// मान घोषणा (Variable)\nमान सूचकांक = 0\nमान संदेश = "नमस्ते"`,
                    python: `# Variable declaration\nसूचकांक = 0\nसंदेश = "नमस्ते"`,
                };
            } else if (lang === 'english') {
                return {
                    tamil: `// Variable declaration\nlet index = 0\nlet message = "Hello"`,
                    python: `# Variable declaration\nindex = 0\nmessage = "Hello"`,
                };
            } else {
                return {
                    tamil: `// மாறி அறிவிப்பு (Variable)\nஎண் எண்ணிக்கை = 0\nசரம் செய்தி = "வணக்கம்"`,
                    python: `# Variable declaration\nஎண்ணிக்கை = 0\nசெய்தி = "வணக்கம்"`,
                };
            }
        default:
            return {
                tamil: lang === 'hindi' ? `छापें("त्रुटि")` : (lang === 'english' ? `print("error")` : `அச்சிடு("பிழை")`),
                python: `print("error")`
            };
    }
}

// Build a structured implementation plan response for compound prompts
function buildCompoundResponse(constructs, instruction) {
    const count = constructs.length;
    const targetLang = detectTargetLanguage(instruction);

    let innerTamil = targetLang === 'hindi' ? 'छापें("सफल")' : (targetLang === 'english' ? 'print("success")' : 'அச்சிடு("இயங்குகிறது")');
    let innerPython = `print("success")`;

    // Build from inside out (last construct wraps the innermost)
    for (let i = constructs.length - 1; i >= 0; i--) {
        const c = constructs[i];
        if (i === constructs.length - 1) {
            const gen = generateConstructCode(c.key, targetLang);
            innerTamil = gen.tamil;
            innerPython = gen.python;
        } else {
            const gen = generateConstructCode(c.key, targetLang, innerTamil);
            innerTamil = gen.tamil;
            innerPython = gen.python;
        }
    }

    // Build plan text
    const planSteps = constructs.map((c, i) => `**${i + 1}. ${c.label}**`).join('\n');

    // Build explanation per construct
    const explanations = {
        while_loop: targetLang === 'hindi' ? 'जबतक चक्र (While loop) — शर्त सही होने तक बार-बार निष्पादित करता है।' : (targetLang === 'english' ? 'While loop — repeats execution as long as a condition is true.' : 'இருக்கும்வரை சுழற்சி (While loop) — நிபந்நனை உண்மையாக இருக்கும் வரை மீண்டும் மீண்டும் இயக்கும்.'),
        for_loop: targetLang === 'hindi' ? 'प्रत्येक चक्र (For loop) — एक निश्चित सीमा तक बार-बार निष्पादित करता है।' : (targetLang === 'english' ? 'For loop — repeats execution across a given range.' : 'சுழற்சி (For loop) — ஒரு குறிப்பிட்ட வரம்பு வரை மீண்டும் மீண்டும் இயக்கும்.'),
        nested_loop: targetLang === 'hindi' ? 'दोहरा चक्र (Nested loop) — जब एक लूप के अंदर दूसरा लूप चलता है।' : (targetLang === 'english' ? 'Nested loop — embeds a loop inside another loop body.' : 'இரட்டை சுழற்சி (Nested loop) — ஒரு சுழற்சிக்குள் மற்றொரு சுழற்சி இயக்கும்.'),
        if_else: targetLang === 'hindi' ? 'शर्त विश्लेषण (If/Else) — शर्तों की जाँच कर विभिन्न परिणाम देता है।' : (targetLang === 'english' ? 'Conditional (If/Else) — evaluates condition paths.' : 'நிபந்தனை (If/Else) — கொடுக்கப்பட்ட நிபந்தனையை சரிபார்த்து வெவ்வேறு பாதைகளில் செயல்படும்.'),
        function: targetLang === 'hindi' ? 'कार्य (Function) — एक पुन: प्रयोज्य कोड ब्लॉक।' : (targetLang === 'english' ? 'Function — defines a reusable block of code.' : 'செயல்பாடு (Function) — மீண்டும் பயன்படுத்தக்கூடிய குறியீட்டுத் தொகுதி.'),
        class: targetLang === 'hindi' ? 'वर्ग (Class) — ऑब्जेक्ट बनाने का खाका।' : (targetLang === 'english' ? 'Class — blueprints object creations.' : 'வகுப்பு (Class) — பொருள்களை (Objects) உருவாக்கும் வரைபடம்.'),
        variable: targetLang === 'hindi' ? 'मान घोषणा (Variable) — डेटा सहेजने का चर स्थान।' : (targetLang === 'english' ? 'Variable — stores value information.' : 'மாறி (Variable) — தரவுகளை நினைவகத்தில் சேமிக்கப் பயன்படுகிறது.'),
    };

    const stepExplanations = constructs
        .map((c, i) => `**Step ${i + 1}:** ${explanations[c.key] || c.label}`)
        .join('\n');

    const codeTag = targetLang === 'hindi' ? 'hindi' : (targetLang === 'english' ? 'english' : 'tamil');

    let title = targetLang === 'hindi'
        ? "🧩 **क्रियान्वयन योजना (Implementation Plan)**"
        : (targetLang === 'english' ? "🧩 **Implementation Plan**" : "🧩 **செயல்பாட்டுத் திட்டம் (Implementation Plan)**");
    let codeLabel = targetLang === 'hindi'
        ? "**मुलान कोड (Hindi Syntax):**"
        : (targetLang === 'english' ? "**Mulan Code (English Syntax):**" : "**தமிழ் குறியீடு:**");
    let descLabel = targetLang === 'hindi'
        ? "**पद्धति स्पष्टीकरण (Step-by-step Explanation):**"
        : (targetLang === 'english' ? "**Step-by-step Explanation:**" : "**விளக்கம்:**");

    const output =
        `${title}
Detected constructs (${count}): ${constructs.map(c => c.label).join(', ')}

${planSteps}

---

${codeLabel}
\`\`\`${codeTag}
${innerTamil}
\`\`\`

${descLabel}
${stepExplanations}`;

    return output;
}

// ─────────────────────────────────────────────────────────────

export function parseInstructionAndGenerate(instruction) {
    const instLower = instruction.toLowerCase();
    const numberMatches = instruction.match(/\b\d+\b/g);
    const numbers = numberMatches ? numberMatches.map(Number) : [];
    const targetLang = detectTargetLanguage(instruction);

    // 1. Nested loop
    if (instLower.includes("nested") || instLower.includes("இரட்டை") || instLower.includes("दोहरा") || ((instLower.includes("loop") || instLower.includes("चक्र")) && numbers.length >= 2 && (instLower.includes("outer") || instLower.includes("inner")))) {
        let outerStart = 0, outerEnd = 5, innerStart = 0, innerEnd = 5;
        if (numbers.length >= 4) {
            [outerStart, outerEnd, innerStart, innerEnd] = numbers;
        } else if (numbers.length === 2) {
            [outerEnd, innerEnd] = numbers;
        } else if (numbers.length === 1) {
            outerEnd = innerEnd = numbers[0];
        }

        let code = "";
        let python = "";

        if (targetLang === 'hindi') {
            code = `// दोहरा चक्र (Nested loop)
प्रत्येक i में ${outerStart}..${outerEnd}
{
    प्रत्येक j में ${innerStart}..${innerEnd}
    {
        छापें(i, j)
    }
}`;
            python = `# Translated Python Code
for i in range(${outerStart}, ${outerEnd} + 1):
    for j in range(${innerStart}, ${innerEnd} + 1):
        print(i, j)`;
        } else if (targetLang === 'english') {
            code = `// Nested loop
for i in ${outerStart}..${outerEnd}
{
    for j in ${innerStart}..${innerEnd}
    {
        print(i, j)
    }
}`;
            python = `# Translated Python Code
for i in range(${outerStart}, ${outerEnd} + 1):
    for j in range(${innerStart}, ${innerEnd} + 1):
        print(i, j)`;
        } else {
            code = `// இரட்டை சுழற்சி (Nested loop)
ஒவ்வொரு i இல் ${outerStart}..${outerEnd}
{
    ஒவ்வொரு j இல் ${innerStart}..${innerEnd}
    {
        அச்சிடு(i, j)
    }
}`;
            python = `# Translated Python Code
for i in range(${outerStart}, ${outerEnd} + 1):
    for j in range(${innerStart}, ${innerEnd} + 1):
        print(i, j)`;
        }
        return { code, python, targetLang };
    }

    // 2. While loop
    if (instLower.includes("while") || instLower.includes("இருக்கும்வரை") || instLower.includes("போது") || instLower.includes("जबतक") || instLower.includes("जब तक")) {
        const condMatch = instruction.match(/([a-zA-Z_0-9\u0B80-\u0BFF\u0900-\u097F]+)\s*(<|>|==|<=|>=)\s*([a-zA-Z_0-9\u0B80-\u0BFF\u0900-\u097F]+)/);
        let varName = targetLang === 'hindi' ? "सूचक" : (targetLang === 'english' ? "count" : "எண்ணிக்கை");
        let cond = "";
        if (condMatch) {
            const [, v, op, val] = condMatch;
            varName = v;
            cond = `${v} ${op} ${val}`;
        } else {
            const filler = new Set(['while', 'loop', 'create', 'a', 'with', 'condition', 'cond', 'is', 'less', 'than', 'greater']);
            const words = instruction.match(/[a-zA-Z_0-9\u0B80-\u0BFF\u0900-\u097F]+/g) || [];
            const codeWords = words.filter(w => !filler.has(w.toLowerCase()));
            if (codeWords.length > 0) {
                varName = codeWords[0];
            }
            const limit = numbers.length > 0 ? numbers[0] : 5;
            cond = `${varName} < ${limit}`;
        }

        let code = "";
        let python = "";

        if (targetLang === 'hindi') {
            code = `// जबतक चक्र (While loop)
मान ${varName} = 0
जबतक (${cond})
{
    छापें(${varName})
    ${varName} = ${varName} + 1
}`;
            python = `# Translated Python Code
${varName} = 0
while (${cond}):
    print(${varName})
    ${varName} = ${varName} + 1`;
        } else if (targetLang === 'english') {
            code = `// While loop
let ${varName} = 0
while (${cond})
{
    print(${varName})
    ${varName} = ${varName} + 1
}`;
            python = `# Translated Python Code
${varName} = 0
while (${cond}):
    print(${varName})
    ${varName} = ${varName} + 1`;
        } else {
            code = `// இருக்கும்வரை சுழற்சி (While loop)
எண் ${varName} = 0
இருக்கும்வரை (${cond})
{
    அச்சிடு(${varName})
    ${varName} = ${varName} + 1
}`;
            python = `# Translated Python Code
${varName} = 0
while (${cond}):
    print(${varName})
    ${varName} = ${varName} + 1`;
        }
        return { code, python, targetLang };
    }

    // 3. For loop
    if (instLower.includes("for") || instLower.includes("சுழற்சி") || instLower.includes("loop") || instLower.includes("மடக்கு") || instLower.includes("लूप") || instLower.includes("चक्र") || instLower.includes("प्रत्येक")) {
        const varMatch = instruction.match(/\b(i|j|k|x|y|अ|आ|सूचक|எண்|வயது)\b/);
        const varName = varMatch ? varMatch[1] : "i";
        const start = numbers.length >= 2 ? numbers[0] : 0;
        const end = numbers.length >= 2 ? numbers[1] : (numbers.length === 1 ? numbers[0] : 10);

        let code = "";
        let python = "";

        if (targetLang === 'hindi') {
            code = `// प्रत्येक चक्र (For loop)
प्रत्येक ${varName} में ${start}..${end}
{
    छापें(${varName})
}`;
            python = `# Translated Python Code
for ${varName} in range(${start}, ${end} + 1):
    print(${varName})`;
        } else if (targetLang === 'english') {
            code = `// For loop
for ${varName} in ${start}..${end}
{
    print(${varName})
}`;
            python = `# Translated Python Code
for ${varName} in range(${start}, ${end} + 1):
    print(${varName})`;
        } else {
            code = `// சுழற்சி முறை (For loop)
ஒவ்வொரு ${varName} இல் ${start}..${end}
{
    அச்சிடு(${varName})
}`;
            python = `# Translated Python Code
for ${varName} in range(${start}, ${end} + 1):
    print(${varName})`;
        }
        return { code, python, targetLang };
    }

    // 4. If / Else
    if (instLower.includes("if") || instLower.includes("எனில்") || instLower.includes("என்றால்") || instLower.includes("else") || instLower.includes("இல்லையெனில்") || instLower.includes("यदि") || instLower.includes("अगर") || instLower.includes("अन्यथा") || instLower.includes("condition") || instLower.includes("शर्त")) {
        const condMatch = instruction.match(/([a-zA-Z_0-9\u0B80-\u0BFF\u0900-\u097F]+)\s*(<|>|==|<=|>=)\s*([a-zA-Z_0-9\u0B80-\u0BFF\u0900-\u097F]+)/);
        let cond = condMatch ? condMatch[0] : (targetLang === 'hindi' ? "आयु >= 18" : (targetLang === 'english' ? "age >= 18" : "வயது >= 18"));
        let varName = condMatch ? condMatch[1] : (targetLang === 'hindi' ? "आयु" : (targetLang === 'english' ? "age" : "வயது"));

        let code = "";
        let python = "";

        if (targetLang === 'hindi') {
            code = `// शर्त (If/Else)
मान ${varName} = 20
यदि (${cond})
{
    छापें("योग्यता")
}
अन्यथा
{
    छापें("अयोग्यता")
}`;
            python = `# Translated Python Code
${varName} = 20
if (${cond}):
    print("योग्यता")
else:
    print("अयोग्यता")`;
        } else if (targetLang === 'english') {
            code = `// Condition (If/Else)
let ${varName} = 20
if (${cond})
{
    print("eligible")
}
else
{
    print("ineligible")
}`;
            python = `# Translated Python Code
${varName} = 20
if (${cond}):
    print("eligible")
else:
    print("ineligible")`;
        } else {
            code = `// நிபந்தனை (If/Else)
எண் ${varName} = 20
என்றால் (${cond})
{
    அச்சிடு("உண்மை")
}
இல்லையெனில்
{
    அச்சிடு("தவறு")
}`;
            python = `# Translated Python Code
${varName} = 20
if (${cond}):
    print("உண்மை")
else:
    print("தவறு")`;
        }
        return { code, python, targetLang };
    }

    // 5. Variables
    if (instLower.includes("var") || instLower.includes("மாறி") || instLower.includes("declare") || instLower.includes("create") || instLower.includes("initialize") || instLower.includes("set") || instLower.includes("எண்") || instLower.includes("சரம்") || instLower.includes("தசமம்") || instLower.includes("தர்க்கம்") || instLower.includes("मान") || instLower.includes("मानें") || instLower.includes("चर")) {
        const words = instruction.match(/[a-zA-Z_0-9\u0B80-\u0BFF\u0900-\u097F]+/g) || [];
        let name = targetLang === 'hindi' ? "डेटा" : (targetLang === 'english' ? "value" : "மதிப்பு");
        const filler = new Set(['create', 'variable', 'integer', 'string', 'float', 'boolean', 'declare', 'called', 'with', 'value', 'set', 'initialize', 'an', 'a', 'in', 'mylang', 'mulan', 'tamil', 'hindi', 'english']);
        const candidates = words.filter(w => !filler.has(w.toLowerCase()) && isNaN(w));
        if (candidates.length > 0) {
            name = candidates[0];
        }

        let val = "10";
        if (numbers.length > 0) {
            val = String(numbers[0]);
        }
        const valMatch = instruction.match(/"([^"]*)"|'([^']*)'/);
        if (valMatch) {
            val = `"${valMatch[1] || valMatch[2]}"`;
        }

        let code = "";
        let python = "";

        if (targetLang === 'hindi') {
            code = `// मान घोषणा (Variable declaration)
मान ${name} = ${val}`;
            python = `# Translated Python Code
${name} = ${val}`;
        } else if (targetLang === 'english') {
            code = `// Variable declaration
let ${name} = ${val};`;
            python = `# Translated Python Code
${name} = ${val}`;
        } else {
            let vType = "எண் ";
            if (val.startsWith('"')) {
                vType = "சரம் ";
            } else if (val.includes('.')) {
                vType = "தசமம் ";
            } else if (['true', 'false', 'உண்மை', 'தவறு'].includes(val.toLowerCase())) {
                vType = "தர்க்கம் ";
                val = ['true', 'உண்மை'].includes(val.toLowerCase()) ? 'உண்மை' : 'தவறு';
            }
            code = `// மாறி அறிவிப்பு (Variable declaration)
${vType}${name} = ${val}`;
            const pyVal = val.replace(/உண்மை/g, 'True').replace(/தவறு/g, 'False');
            python = `# Translated Python Code
${name} = ${pyVal}`;
        }
        return { code, python, targetLang };
    }

    return null;
}

// 3. Central Inference Core (offline-first with port 8000 prediction support)
export async function getArivuAIResponse(instruction) {
    const instLower = instruction.toLowerCase();

    // If the user explicitly requests a specific language, skip the
    // Tamil-only backend (which always adds Python blocks) and use the
    // client-side multilingual engine directly.
    const hasExplicitLangRequest =
        instLower.includes('hindi') || instLower.includes('हिंदी') ||
        instLower.includes('हिन्दी') || instLower.includes('english') ||
        instLower.includes('अंग्रेजी') || instLower.includes('ஆங்கிலம்') ||
        instLower.includes('tamil') || instLower.includes('தமிழ்');


    if (!hasExplicitLangRequest) {
        // Hit backend only when no explicit language preference is given.
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 1500); // 1.5s short timeout

            const res = await fetch('http://localhost:8000/predict', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    instruction: instruction,
                    max_new_tokens: 256,
                    temperature: 0.8,
                    top_k: 50,
                    top_p: 0.95
                }),
                signal: controller.signal
            });

            clearTimeout(timeoutId);

            if (res.ok) {
                const data = await res.json();
                if (data && data.output) {
                    return {
                        output: data.output,
                        source: 'backend'
                    };
                }
            }
        } catch (err) {
            // If backend is not active or times out, proceed to client-side logic
        }
    } // end if (!hasExplicitLangRequest)

    // CLIENT-SIDE LOCAL LLM EMULATOR
    const instLowerTrimmed = instLower.trim();

    // 1. Check conversational responses (greetings, help, concept explains)
    const convReply = checkConversationalResponse(instruction);
    if (convReply) {
        return { output: convReply, source: 'local' };
    }

    // 2. COMPOUND PROMPT DETECTION — runs before single-construct parsers
    const compoundTriggers = [' and ', ' inside ', ' within ', ' with ', ' containing ', ' include ', ' then ', ' also ', ' plus ', ' embed ', ' put ', ' और ', ' तथा '];
    const hasCombinator = compoundTriggers.some(t => instLower.includes(t)) || instruction.includes(' और ') || instruction.includes(' तथा ');
    if (hasCombinator) {
        const constructs = detectConstructs(instruction);
        if (constructs.length >= 2) {
            const planOutput = buildCompoundResponse(constructs, instruction);
            return { output: planOutput, source: 'local' };
        }
    }

    // 2. Check if the user input is Python code
    let isPythonCode = false;
    if (
        /^(def\s+\w+|import\s+\w+|class\s+\w+:|for\s+\w+\s+in\s+range|while\s+|print\()/.test(instLower) ||
        (instLower.includes('def ') && instLower.endsWith(':')) ||
        (instLower.includes('=') && (instLower.includes('len(') || instLower.includes('range(') || instLower.includes('append(')))
    ) {
        isPythonCode = true;
    }

    if (isPythonCode) {
        const targetLang = detectTargetLanguage(instruction);
        const tamilCode = transpilePythonToTamil(instruction);
        const explanation = getExplanation("python_code", targetLang);
        const codeTag = targetLang === 'hindi' ? 'hindi' : (targetLang === 'english' ? 'english' : 'tamil');

        let codeLabel = targetLang === 'hindi'
            ? "**मुलान कोड (Hindi Syntax):**"
            : (targetLang === 'english' ? "**Mulan Code (English Syntax):**" : "**தமிழ் குறியீடு:**");
        let descLabel = targetLang === 'hindi'
            ? "**स्पष्टीकरण (Explanation):**"
            : (targetLang === 'english' ? "**Explanation:**" : "**விளக்கம்:**");

        const output = `${codeLabel}
\`\`\`${codeTag}
${tamilCode}
\`\`\`

${descLabel}
${explanation}`;
        return { output, source: 'local' };
    }

    // 3. Try parsing matching templates
    const dynamicMatch = parseInstructionAndGenerate(instruction);
    if (dynamicMatch) {
        const code = dynamicMatch.code;
        const lang = dynamicMatch.targetLang;
        const matchedKey = determineMatchedKey(code);
        const explanation = getExplanation(matchedKey, lang);
        const codeTag = lang === 'hindi' ? 'hindi' : (lang === 'english' ? 'english' : 'tamil');

        let codeLabel = lang === 'hindi'
            ? "**मुलान कोड (Hindi Syntax):**"
            : (lang === 'english' ? "**Mulan Code (English Syntax):**" : "**தமிழ் குறியீடு:**");
        let descLabel = lang === 'hindi'
            ? "**स्पष्टीकरण (Explanation):**"
            : (lang === 'english' ? "**Explanation:**" : "**விளக்கம்:**");

        const output = `${codeLabel}
\`\`\`${codeTag}
${code}
\`\`\`

${descLabel}
${explanation}`;
        return { output, source: 'local' };
    }

    // 4. Try parsing as raw code input (Tamil, English, or bilingual shorthands)
    const codeKeywords = ['எண்', 'தசமம்', 'சரம்', 'தர்க்கம்', 'செயல்பாடு', 'செயல்', 'சுழற்சி', 'மடக்கு', 'இருக்கும்வரை', 'எனில்', 'வகுப்பு', 'அச்சிடு', 'காட்டு', 'திருப்பு', 'def ', 'fn ', 'while', 'print(', 'log(', 'return ', 'for ', 'class ', 'if ', 'मान', 'कार्य', 'जबतक', 'छापें', 'प्रत्येक'];
    const isRawCode = instruction.includes('\n') || codeKeywords.some(kw => instruction.includes(kw) || instruction.toLowerCase().includes(kw.toLowerCase()));
    if (isRawCode) {
        const targetLang = detectTargetLanguage(instruction);
        const explanation = getExplanation("tamil_code", targetLang);
        const codeTag = targetLang === 'hindi' ? 'hindi' : (targetLang === 'english' ? 'english' : 'tamil');

        let codeLabel = targetLang === 'hindi'
            ? "**मुलान कोड (Hindi Syntax):**"
            : (targetLang === 'english' ? "**Mulan Code (English Syntax):**" : "**தமிழ் குறியீடு:**");
        let descLabel = targetLang === 'hindi'
            ? "**स्पष्टीकरण (Explanation):**"
            : (targetLang === 'english' ? "**Explanation:**" : "**விளக்கம்:**");

        const output = `${codeLabel}
\`\`\`${codeTag}
${instruction}
\`\`\`

${descLabel}
${explanation}`;
        return { output, source: 'local' };
    }

    // 5. Default fallback
    const targetLang = detectTargetLanguage(instruction);
    const codeTag = targetLang === 'hindi' ? 'hindi' : (targetLang === 'english' ? 'english' : 'tamil');
    let defaultCode = "";

    if (targetLang === 'hindi') {
        defaultCode = `// मान घोषणा (Variables)
मान संदेश = "नमस्ते दुनिया"
छापें(संदेश)`;
    } else if (targetLang === 'english') {
        defaultCode = `// Variables
let message = "Hello World";
print(message);`;
    } else {
        defaultCode = `// மாறிகள் (Variables)
சரம் செய்தி = "வணக்கம் உலகம்"
அச்சிடு(செய்தி)`;
    }

    const explanation = getExplanation("variable", targetLang);
    let codeLabel = targetLang === 'hindi'
        ? "**मुलान कोड (Hindi Syntax):**"
        : (targetLang === 'english' ? "**Mulan Code (English Syntax):**" : "**தமிழ் குறியீடு:**");
    let descLabel = targetLang === 'hindi'
        ? "**स्पष्टीकरण (Explanation):**"
        : (targetLang === 'english' ? "**Explanation:**" : "**விளக்கம்:**");

    const output = `${codeLabel}
\`\`\`${codeTag}
${defaultCode}
\`\`\`

${descLabel}
${explanation}`;
    return { output, source: 'local' };
}
