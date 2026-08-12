const executionManager = require('./ExecutionManager');
const crypto = require('crypto');

// Generate 2000 lines of python code
let largePythonCode = '';
for (let i = 0; i < 2000; i++) {
    largePythonCode += `x_${i} = ${i}\n`;
}
largePythonCode += `
import sys
import time
name = sys.stdin.readline().strip()
age = sys.stdin.readline().strip()
print(f"Hello {name}, age {age}")
print("Total lines assigned: 2000")
`;

// Mock WS
class MockWS {
    send(data) {
        console.log("WS OUT:", JSON.parse(data));
    }
}

async function runTests() {
    console.log("--- PYTHON TEST (2000 lines + STDIN) ---");
    const ws1 = new MockWS();
    await executionManager.execute(crypto.randomUUID(), 'python', largePythonCode, 'Naveen\n22\n', ws1);
    
    console.log("\n--- NODEJS TEST ---");
    const ws2 = new MockWS();
    await executionManager.execute(crypto.randomUUID(), 'javascript', 'console.log("Hello Node")\n', '', ws2);
    
    console.log("\n--- JAVA TEST ---");
    const ws3 = new MockWS();
    const javaCode = `
import java.util.Scanner;
public class Main {
    public static void main(String[] args) {
        Scanner scanner = new Scanner(System.in);
        String name = scanner.nextLine();
        System.out.println("Java says hello " + name);
    }
}
    `;
    await executionManager.execute(crypto.randomUUID(), 'java', javaCode, 'JavaUser\n', ws3);
    
    console.log("\n--- TIMEOUT TEST (Python infinite loop) ---");
    const ws4 = new MockWS();
    await executionManager.execute(crypto.randomUUID(), 'python', 'while True: pass', '', ws4);
    
    console.log("\n--- ERROR TEST (Python syntax error) ---");
    const ws5 = new MockWS();
    await executionManager.execute(crypto.randomUUID(), 'python', 'print(hello world)', '', ws5);
}

runTests().catch(console.error);
