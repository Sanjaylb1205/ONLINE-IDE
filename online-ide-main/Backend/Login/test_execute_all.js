const axios = require('axios');

const tests = [
    { language: 'typescript', code: 'const name: string = "Naveen"; console.log("Hello " + name);', stdin: '' },
    { language: 'csharp', code: 'using System; class Program { static void Main() { Console.WriteLine("Hello Naveen"); } }', stdin: '' },
    { language: 'rust', code: 'fn main() { println!("Hello Naveen"); }', stdin: '' },
    { language: 'go', code: 'package main; import "fmt"; func main() { fmt.Println("Hello Naveen") }', stdin: '' },
    { language: 'kotlin', code: 'fun main() { println("Hello Naveen") }', stdin: '' },
    { language: 'ruby', code: 'puts "Hello Naveen"', stdin: '' },
    { language: 'swift', code: 'print("Hello Naveen")', stdin: '' },
    { language: 'dart', code: 'void main() { print("Hello Naveen"); }', stdin: '' },
    { language: 'perl', code: 'print "Hello Naveen\\n";', stdin: '' },
    { language: 'scala', code: 'object Main { def main(args: Array[String]): Unit = { println("Hello Naveen") } }', stdin: '' },
    { language: 'julia', code: 'println("Hello Naveen")', stdin: '' }
];

async function runTests() {
    for (const test of tests) {
        try {
            console.log(`Testing ${test.language}...`);
            const response = await axios.post('http://localhost:5000/api/execute', test);
            console.log(response.data);
        } catch (e) {
            console.error(`Error in ${test.language}:`, e.response ? e.response.data : e.message);
        }
    }
}

runTests();
