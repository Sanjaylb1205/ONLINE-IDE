const WebSocket = require('ws');
const path = require('path');

const runTest = (language, code, expectedPrompts, inputs) => {
    return new Promise((resolve, reject) => {
        const ws = new WebSocket('ws://localhost:5000/execute');
        
        ws.on('open', () => {
            console.log(`Testing ${language}...`);
            ws.send(JSON.stringify({
                type: 'start',
                language: language,
                code: code
            }));
        });

        let outputStr = "";
        let currentInputIndex = 0;

        ws.on('message', (msg) => {
            const data = JSON.parse(msg);
            if (data.type === 'stdout') {
                process.stdout.write(data.data);
                outputStr += data.data;
                
                if (currentInputIndex < expectedPrompts.length && outputStr.includes(expectedPrompts[currentInputIndex])) {
                    const inputToSend = inputs[currentInputIndex];
                    currentInputIndex++; // increment before sending to avoid duplicate sends
                    setTimeout(() => {
                        ws.send(JSON.stringify({ type: 'stdin', data: inputToSend + '\\n' }));
                    }, 200);
                }
            } else if (data.type === 'stderr') {
                process.stderr.write(data.data);
            } else if (data.type === 'exit') {
                console.log(`\\n${language} process exited with code ${data.code}`);
                resolve(data.code);
            }
        });

        ws.on('error', (err) => {
            console.error(`${language} WS Error`, err);
            reject(err);
        });
    });
};

const runAll = async () => {
    const cppCode = `
#include <iostream>
#include <string>
using namespace std;
int main() {
    cout << "Enter a number: ";
    int a;
    cin >> a;
    cout << "You entered " << a << "\\n";
    return 0;
}
`;
    await runTest('cpp', cppCode, ['Enter a number: '], ['42']);

    const javaCode = `
import java.util.Scanner;
public class Main {
    public static void main(String[] args) {
        Scanner scanner = new Scanner(System.in);
        System.out.print("Enter string: ");
        String str = scanner.nextLine();
        System.out.println("Echo: " + str);
    }
}
`;
    await runTest('java', javaCode, ['Enter string: '], ['Hello Java']);

    const nodeCode = `
const readline = require('readline').createInterface({
  input: process.stdin,
  output: process.stdout
});
readline.question('Node input: ', name => {
  console.log(\`Hi \${name}!\`);
  readline.close();
});
`;
    await runTest('javascript', nodeCode, ['Node input: '], ['JS-User']);
    
    console.log("All execution tests finished.");
    process.exit(0);
};

runAll();
