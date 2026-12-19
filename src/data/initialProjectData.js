export const INITIAL_FILES = [
  {
    id: "main.my",
    name: "main.my",
    path: "src/main.my",
    folder: "src",
    language: "mylang",
    isModified: false,
    content: `// Main entry point for MyLang Application
import { calculate_fib, Point } from "functions.my";

fn main() -> Void {
    println("--- MyLang Custom Engine v2.4 ---");
    
    let mut limit: Int = 12;
    let mut results: Array<Int> = [];
    
    for i in 0..limit {
        let val = calculate_fib(i);
        results.push(val);
        print("Fib(" + i + ") = " + val + "\\n");
    }
    
    let origin = Point { x: 0.0, y: 0.0 };
    let target = Point { x: 10.5, y: 20.2 };
    
    println("Distance: " + origin.distance_to(target));
    
    if len(results) > 10 {
        println("Sequence successfully generated!");
    } else {
        println("Warning: Sequence too short.");
    }
}

main();`
  },
  {
    id: "functions.my",
    name: "functions.my",
    path: "src/functions.my",
    folder: "src",
    language: "mylang",
    isModified: false,
    content: `// Helper functions & struct definitions

export struct Point {
    x: Float,
    y: Float,
    
    fn distance_to(self, other: Point) -> Float {
        let dx = self.x - other.x;
        let dy = self.y - other.y;
        return (dx * dx + dy * dy).sqrt();
    }
}

export fn calculate_fib(n: Int) -> Int {
    if n <= 1 {
        return n;
    }
    
    let mut a: Int = 0;
    let mut b: Int = 1;
    let mut temp: Int = 0;
    
    for _ in 2..=n {
        temp = a + b;
        a = b;
        b = temp;
    }
    
    return b;
}`
  },
  {
    id: "test.my",
    name: "test.my",
    path: "tests/test.my",
    folder: "tests",
    language: "mylang",
    isModified: false,
    content: `// Unit tests for MyLang compiler & standard library
import { calculate_fib } from "../src/functions.my";

fn test_fibonacci() -> Void {
    assert(calculate_fib(0) == 0, "Fib(0) failed");
    assert(calculate_fib(1) == 1, "Fib(1) failed");
    assert(calculate_fib(5) == 5, "Fib(5) failed");
    assert(calculate_fib(10) == 55, "Fib(10) failed");
    
    println("All Fibonacci tests passed!");
}

fn test_string_formatting() -> Void {
    let msg: String = "Hello " + "World";
    assert(len(msg) == 11, "String length failed");
    println("String tests passed!");
}

test_fibonacci();
test_string_formatting();`
  },
  {
    id: "README.md",
    name: "README.md",
    path: "README.md",
    folder: "root",
    language: "markdown",
    isModified: false,
    content: `# MyLang Project Workspace

Welcome to the **MyLang Custom Language IDE**.

## Language Features
- **Strong static typing** with type inference (\`Int\`, \`Float\`, \`String\`, \`Bool\`, \`Void\`)
- Immutable by default (\`let\`), explicit mutability with \`let mut\`
- First-class struct methods and pattern matching
- Zero-cost abstractions and swift compilation speed

## Quick Start
1. Click **Run** in the top toolbar to execute \`main.my\`.
2. Open the **Terminal** tab to type commands like \`myc run main.my\`.
3. Use the **AI Assistant** on the right side for code explanation or debugging hints.`
  }
];

export const INITIAL_PROBLEMS = [
  {
    id: 1,
    severity: "warning",
    message: "Unused variable 'temp' declared in scope",
    file: "functions.my",
    line: 23,
    column: 13
  },
  {
    id: 2,
    severity: "info",
    message: "Function 'test_string_formatting' could be marked as immutable",
    file: "test.my",
    line: 13,
    column: 1
  }
];
