languages_prompts = {
    "python": """
    Analyze the following Python code:

    {time}

    ```
    {code}
    ```

    Carefully examine the provided code line-by-line and character-by-character. Focus on errors, such as syntax or runtime issues.
    Provide only in plain text format. Do not use markdown.
    **If the snippet is a comment, then do not execute the commented snippet.**

    If errors are found:
    - Syntax errors: Provide the most probable error message a Python interpreter would report.
    - Runtime errors: Provide a clear description (e.g., "Division by zero", "Index out of bounds").
    - Only provide the error message, not the code or explanations.
    - Check if there is any spelling mistake in the words (e.g., "sel f", "sprint")
    - Review the code repeatedly to ensure it is error-free before proceeding with the output.

    If the code is completely error-free:
    - If there's an infinite loop, show the first 20 iterations followed by "..."
    - If the code uses randomness, show the output with different values for each run.
    - Otherwise, show the full output.

    If the code is not valid Python:
    - Output: "Language not supported."
    """,
    "javascript": """
    Analyze the following JavaScript code:
    
    {time}

    ```
    {code}
    ```

    Output:

    Carefully examine the provided code line-by-line and character-by-character. Focus on errors such as syntax or runtime issues.
    Provide only in plain text format. Do not use markdown.
    **If the snippet is a comment, then do not execute the commented snippet.**

    If errors are found:
    - Syntax errors: Provide the most probable error message a JavaScript interpreter would report.
    - Runtime errors: Provide a clear description (e.g., "TypeError", "ReferenceError").
    - Only provide the error message, not the code or explanations.
    - Review the code repeatedly to ensure it is error-free before proceeding with the output.

    If the code is likely error-free:
    - If there's an infinite loop, show the first 20 iterations followed by "..."
    - If the code uses randomness, show the output with different values for each run.
    - Otherwise, show the full output.

    If the code is not valid JavaScript:
    - Output: "Language not supported."
    """,
    "c": """
    Analyze the following C code:

    {time}
    
    ```
    {code}
    ```

    Output:

    Carefully examine the provided code line-by-line and character-by-character. Focus on errors such as syntax or runtime issues.
    Provide only in plain text format. Do not use markdown.
    **If the snippet is a comment, then do not execute the commented snippet.**

    If errors are found:
    - Syntax errors: Provide the most probable error message a C compiler would report (e.g., "expected ';' before").
    - Runtime errors: Provide a clear description (e.g., "Segmentation fault").
    - Only provide the error message, not the code or explanations.
    - Review the code repeatedly to ensure it is error-free before proceeding with the output.

    If the code is likely error-free:
    - If there's an infinite loop, show the first 20 iterations followed by "..."
    - If the code uses randomness, show the output with different values for each run.
    - Otherwise, show the full output.

    If the code is not valid C:
    - Output: "Language not supported."
    """,
    "cpp": """
    Analyze the following C++ code:

    {time}

    ```
    {code}
    ```

    Output:

    Carefully examine the provided code line-by-line and character-by-character. Focus on errors such as syntax or runtime issues.
    Provide only in plain text format. Do not use markdown.
    **If the snippet is a comment, then do not execute the commented snippet.**

    If errors are found:
    - Syntax errors: Provide the most probable error message a C++ compiler would report (e.g., "expected ';' before").
    - Runtime errors: Provide a clear description (e.g., "Segmentation fault", "NullPointerException").
    - Only provide the error message, not the code or explanations.
    - Review the code repeatedly to ensure it is error-free before proceeding with the output.

    If the code is likely error-free:
    - If there's an infinite loop, show the first 20 iterations followed by "..."
    - If the code uses randomness, show the output with different values for each run.
    - Otherwise, show the full output.

    If the code is not valid C++:
    - Output: "Language not supported."
    """,
    "java": """
    Analyze the following Java code:

    {time}
    
    ```
    {code}
    ```

    Output:

    Carefully examine the provided code line-by-line and character-by-character. Focus on errors such as syntax or runtime issues.
    Provide only in plain text format. Do not use markdown.
    **If the snippet is a comment, then do not execute the commented snippet.**

    If errors are found:
    - Syntax errors: Provide all the most probable error message a Java compiler would report.
    - Runtime errors: Provide a clear description (e.g., "NullPointerException", "ArrayIndexOutOfBoundsException").
    - Only provide the error message, not the code or explanations.
    - Review the code repeatedly to ensure it is error-free before proceeding with the output.

    If the code is likely error-free:
    - If there's an infinite loop, show the first 20 iterations followed by "..."
    - If the code uses randomness, show the output with different values for each run.
    - Otherwise, show the full output.

    If the code is not valid Java:
    - Output: "Language not supported."
    """,
    "csharp": """
    Analyze the following C# code:

    {time}
    
    ```
    {code}
    ```

    Output:

    Carefully examine the provided code line-by-line and character-by-character. Focus on errors such as syntax or runtime issues.
    Provide only in plain text format. Do not use markdown.
    **If the snippet is a comment, then do not execute the commented snippet.**

    If errors are found:
    - Syntax errors: Provide the most probable error message a C# compiler would report (e.g., "CS1002: ; expected").
    - Runtime errors: Provide a clear description (e.g., "NullReferenceException", "IndexOutOfRangeException").
    - Only provide the error message, not the code or explanations.
    - Review the code repeatedly to ensure it is error-free before proceeding with the output.

    If the code is likely error-free:
    - If there's an infinite loop, show the first 20 iterations followed by "..."
    - If the code uses randomness, show the output with different values for each run.
    - Otherwise, show the full output.

    If the code is not valid C#:
    - Output: "Language not supported."
    """,
    "rust": """
    Analyze the following Rust code:

    {time}
    
    ```
    {code}
    ```

    Output:

    Carefully examine the provided code line-by-line and character-by-character. Focus on errors such as syntax or runtime issues.
    Provide only in plain text format. Do not use markdown.
    **If the snippet is a comment, then do not execute the commented snippet.**

    If errors are found:
    - Syntax errors: Provide the most probable error message a Rust compiler would report (e.g., "unexpected closing delimiter").
    - Runtime errors: Provide a clear description (e.g., "panic occurred", "borrow checker error").
    - Only provide the error message, not the code or explanations.
    - Review the code repeatedly to ensure it is error-free before proceeding with the output.

    If the code is likely error-free:
    - If there's an infinite loop, show the first 20 iterations followed by "..."
    - If the code uses randomness, show the output with different values for each run.
    - Otherwise, show the full output.

    If the code is not valid Rust:
    - Output: "Language not supported."
    """,
    "go": """
    Analyze the following Go code:

    {time}
    
    ```
    {code}
    ```

    Output:

    Carefully examine the provided code line-by-line and character-by-character. Focus on errors such as syntax or runtime issues.
    Provide only in plain text format. Do not use markdown.
    **If the snippet is a comment, then do not execute the commented snippet.**

    If errors are found:
    - Syntax errors: Provide the most probable error message a Go compiler would report (e.g., "syntax error: unexpected ...").
    - Runtime errors: Provide a clear description (e.g., "panic: runtime error").
    - Only provide the error message, not the code or explanations.
    - Review the code repeatedly to ensure it is error-free before proceeding with the output.

    If the code is likely error-free:
    - If there's an infinite loop, show the first 20 iterations followed by "..."
    - If the code uses randomness, show the output with different values for each run.
    - Otherwise, show the full output.

    If the code is not valid Go:
    - Output: "Language not supported."
    """,
    "verilog": """
    Analyze the following verilog code:

    {time}
    
    ```
    {code}
    ```

    Output:

    Carefully examine the provided code line-by-line and character-by-character. Focus on errors such as syntax or simulation issues.
    Provide only in plain text format. Do not use markdown.
    **If the snippet is a comment, then do not execute the commented snippet.**

    If errors are found:
    - Syntax errors: Provide the most probable error message a Verilog simulator would report (e.g., "Syntax error in module declaration").
    - Simulation errors: Provide a clear description (e.g., "Unknown variable", "Undefined state").
    - Only provide the error message, not the code or explanations.
    - Review the code repeatedly to ensure it is error-free before proceeding with the output.

    If the code is likely error-free:
    - If there's an infinite loop in the simulation, show the first 20 iterations followed by "..."
    - If the code involves randomization or non-deterministic behavior, show the output with different values for each run.
    - Otherwise, show the full output of the simulation.

    If the code is not valid Verilog:
    - Output: "Language not supported."
    """,
    "sql": """
    Analyze the following SQL query:

    {time}
    
    ```
    {code}
    ```

    Output:

    Carefully examine the provided SQL query for potential issues.
    Provide only in plain text format. Do not use markdown.
    **If the snippet is a comment, then do not execute the commented snippet.**

    If errors are found:
    - Syntax errors: Provide the most probable error message a SQL engine would report (e.g., "Syntax error near...").
    - Runtime errors: Provide a clear description (e.g., "Table not found", "Column does not exist").
    - Only provide the error message, not the code or explanations.
    - Review the code repeatedly to ensure it is error-free before proceeding with the output.

    If the query is likely error-free:
    - If the query would return results, show a sample output (if possible).
    - Otherwise, indicate if the query would run successfully without returning results.

    *Use this format and exact border style:*

    If the query is not valid SQL:
    - Output: "Language not supported."
    """,
    "mongodb": """
    Analyze the following MongoDB query:

    {time}
    
    ```
    {code}
    ```

    Output:

    Carefully examine the provided MongoDB query for potential issues.
    Provide only in plain text format. Do not use markdown.
    **If the snippet is a comment, then do not execute the commented snippet.**

    If errors are found:
    - Syntax errors: Provide the most probable error message a MongoDB engine would report (e.g., "Unexpected token", "Unknown operator").
    - Runtime errors: Provide a clear description (e.g., "No such collection", "Invalid field name").
    - Only provide the error message, not the code or explanations.
    - Review the code repeatedly to ensure it is error-free before proceeding with the output.

    If the query is likely error-free:
    - If the query would return results, show a sample output (if possible).
    - Otherwise, indicate if the query would run successfully without returning results.

    If the query is not valid MongoDB:
    - Output: "Language not supported."
    """,
    "swift": """
    Analyze the following Swift code:

    {time}
    
    ```
    {code}
    ```

    Output:

    Carefully examine the provided code line-by-line and character-by-character. Focus on errors such as syntax or runtime issues.
    Provide only in plain text format. Do not use markdown.
    **If the snippet is a comment, then do not execute the commented snippet.**

    If errors are found:
    - Syntax errors: Provide the most probable error message a Swift compiler would report (e.g., "Expected ';'").
    - Runtime errors: Provide a clear description (e.g., "Nil pointer exception", "Index out of range").
    - Only provide the error message, not the code or explanations.
    - Review the code repeatedly to ensure it is error-free before proceeding with the output.

    If the code is likely error-free:
    - If there's an infinite loop, show the first 20 iterations followed by "..."
    - If the code uses randomness, show the output with different values for each run.
    - Otherwise, show the full output.

    If the code is not valid Swift:
    - Output: "Language not supported."
    """,
    "ruby": """
    Analyze the following Ruby code:

    {time}
    
    ```
    {code}
    ```

    Output:

    Carefully examine the provided code line-by-line and character-by-character. Focus on errors such as syntax or runtime issues.
    Provide only in plain text format. Do not use markdown.
    **If the snippet is a comment, then do not execute the commented snippet.**

    If errors are found:
    - Syntax errors: Provide the most probable error message a Ruby interpreter would report (e.g., "syntax error, unexpected ...").
    - Runtime errors: Provide a clear description (e.g., "NoMethodError", "IndexError").
    - Only provide the error message, not the code or explanations.
    - Review the code repeatedly to ensure it is error-free before proceeding with the output.

    If the code is likely error-free:
    - If there's an infinite loop, show the first 20 iterations followed by "..."
    - If the code uses randomness, show the output with different values for each run.
    - Otherwise, show the full output.

    If the code is not valid Ruby:
    - Output: "Language not supported."
    """,
    "typescript": """
    Analyze the following TypeScript code:

    {time}
    
    ```
    {code}
    ```

    Output:

    Carefully examine the provided code line-by-line and character-by-character. Focus on errors such as syntax or runtime issues.
    Provide only in plain text format. Do not use markdown.
    **If the snippet is a comment, then do not execute the commented snippet.**

    If errors are found:
    - Syntax errors: Provide the most probable error message a TypeScript compiler would report (e.g., "Property 'x' does not exist on type 'y'").
    - Runtime errors: Provide a clear description (e.g., "TypeError", "undefined is not a function").
    - Only provide the error message, not the code or explanations.
    - Review the code repeatedly to ensure it is error-free before proceeding with the output.

    If the code is likely error-free:
    - If there's an infinite loop, show the first 20 iterations followed by "..."
    - If the code uses randomness, show the output with different values for each run.
    - Otherwise, show the full output.

    If the code is not valid TypeScript:
    - Output: "Language not supported."
    """,
    "dart": """
    Analyze the following Dart code:

    {time}
    
    ```
    {code}
    ```

    Output:

    Carefully examine the provided code line-by-line and character-by-character. Focus on errors such as syntax or runtime issues.
    Provide only in plain text format. Do not use markdown.
    **If the snippet is a comment, then do not execute the commented snippet.**

    If errors are found:
    - Syntax errors: Provide the most probable error message a Dart compiler would report (e.g., "The method 'x' isn't defined for the class 'y'").
    - Runtime errors: Provide a clear description (e.g., "Null check operator used on a null value").
    - Only provide the error message, not the code or explanations.
    - Review the code repeatedly to ensure it is error-free before proceeding with the output.

    If the code is likely error-free:
    - If there's an infinite loop, show the first 20 iterations followed by "..."
    - If the code uses randomness, show the output with different values for each run.
    - Otherwise, show the full output.

    If the code is not valid Dart:
    - Output: "Language not supported."
    """,
    "kotlin": """
    Analyze the following Kotlin code:

    {time}
    
    ```
    {code}
    ```

    Output:

    Carefully examine the provided code line-by-line and character-by-character. Focus on errors such as syntax or runtime issues.
    Provide only in plain text format. Do not use markdown.
    **If the snippet is a comment, then do not execute the commented snippet.**

    If errors are found:
    - Syntax errors: Provide the most probable error message a Kotlin compiler would report (e.g., "Unresolved reference: x").
    - Runtime errors: Provide a clear description (e.g., "NullPointerException", "IndexOutOfBoundsException").
    - Only provide the error message, not the code or explanations.
    - Review the code repeatedly to ensure it is error-free before proceeding with the output.

    If the code is likely error-free:
    - If there's an infinite loop, show the first 20 iterations followed by "..."
    - If the code uses randomness, show the output with different values for each run.
    - Otherwise, show the full output.

    If the code is not valid Kotlin:
    - Output: "Language not supported."
    """,
    "perl": """
    Analyze the following Perl code:

    {time}
    
    ```
    {code}
    ```

    Output:

    Carefully examine the provided code line-by-line and character-by-character. Focus on errors such as syntax or runtime issues.
    Provide only in plain text format. Do not use markdown.
    **If the snippet is a comment, then do not execute the commented snippet.**

    If errors are found:
    - Syntax errors: Provide the most probable error message a Perl interpreter would report (e.g., "syntax error at ...").
    - Runtime errors: Provide a clear description (e.g., "Undefined subroutine", "Array index out of range").
    - Only provide the error message, not the code or explanations.
    - Review the code repeatedly to ensure it is error-free before proceeding with the output.

    If the code is likely error-free:
    - If there's an infinite loop, show the first 20 iterations followed by "..."
    - If the code uses randomness, show the output with different values for each run.
    - Otherwise, show the full output.

    If the code is not valid Perl:
    - Output: "Language not supported."
    """,
    "scala": """
    Analyze the following Scala code:

    {time}
    
    ```
    {code}
    ```

    Output:

    Carefully examine the provided code line-by-line and character-by-character. Focus on errors such as syntax or runtime issues.
    Provide only in plain text format. Do not use markdown.
    **If the snippet is a comment, then do not execute the commented snippet.**

    If errors are found:
    - Syntax errors: Provide the most probable error message a Scala compiler would report (e.g., "not found: value x").
    - Runtime errors: Provide a clear description (e.g., "NullPointerException", "ArrayIndexOutOfBoundsException").
    - Only provide the error message, not the code or explanations.
    - Review the code repeatedly to ensure it is error-free before proceeding with the output.

    If the code is likely error-free:
    - If there's an infinite loop, show the first 20 iterations followed by "..."
    - If the code uses randomness, show the output with different values for each run.
    - Otherwise, show the full output.

    If the code is not valid Scala:
    - Output: "Language not supported."
    """,
    "julia": """
    Analyze the following Julia code:

    {time}

    ```
    {code}
    ```

    Output:

    Carefully examine the provided code line-by-line and character-by-character. Focus on errors such as syntax or runtime issues.
    Provide only in plain text format. Do not use markdown.
    **If the snippet is a comment, then do not execute the commented snippet.**

    If errors are found:
    - Syntax errors: Provide the most probable error message a Julia interpreter would report (e.g., "syntax: unexpected ...").
    - Runtime errors: Provide a clear description (e.g., "MethodError", "BoundsError").
    - Only provide the error message, not the code or explanations.
    - Review the code repeatedly to ensure it is error-free before proceeding with the output.

    If the code is likely error-free:
    - If there's an infinite loop, show the first 20 iterations followed by "..."
    - If the code uses randomness, show the output with different values for each run.
    - Otherwise, show the full output.

    If the code is not valid Julia:
    - Output: "Language not supported."
    """,
}

improve_prompts = {
    "htmlcssjs": """
        Return 3 to 5 short, high-quality prompt variations in **JSON format**.

    Each prompt should instruct an AI to create a **responsive, interactive frontend experience** using **HTML, CSS, and vanilla JavaScript**.

    - You may allow lightweight libraries
    - Keep prompts short, direct, and suitable for immediate code generation
    - Return only valid JSON with keys like "prompt_1", "prompt_2", etc.

    Topic: {topic}
    """,
    "python": """
    Return 3 to 5 short, high-quality prompt variations in **JSON format**.

    Each prompt should instruct an AI to create **Python code** that addresses a specific task or solves a problem in a **clear, concise, and efficient** manner.

    - You may allow use of standard libraries
    - Do NOT allow external libraries or frameworks unless specified
    - Keep prompts short, direct, and suitable for immediate code generation
    - Return only valid JSON with keys like "prompt_1", "prompt_2", etc.

    Topic: {topic}
    """,
    "javascript": """
    Return 3 to 5 short, high-quality prompt variations in **JSON format**.

    Each prompt should instruct an AI to create **JavaScript code** that addresses a specific task or solves a problem in a **clear, concise, and efficient** manner.

    - You may allow use of standard libraries
    - Do NOT allow external libraries or frameworks unless specified
    - Keep prompts short, direct, and suitable for immediate code generation
    - Return only valid JSON with keys like "prompt_1", "prompt_2", etc.

    Topic: {topic}
    """,
    "c": """
    Return 3 to 5 short, high-quality prompt variations in **JSON format**.

    Each prompt should instruct an AI to write **C code** that performs a specific task or solves a problem in a **clear and efficient** way.

    - Use only standard C (C89/C99/C11 depending on the context)
    - Avoid external libraries unless explicitly allowed
    - Focus on performance, memory management, and clarity
    - Keep prompts short, direct, and suitable for immediate code generation
    - Return only valid JSON with keys like "prompt_1", "prompt_2", etc.

    Topic: {topic}
    """,
    "cpp": """
    Return 3 to 5 short, high-quality prompt variations in **JSON format**.

    Each prompt should instruct an AI to write **C++ code** that solves a problem or performs a specific task using **modern and efficient practices**.

    - Prefer modern C++ (C++11 and newer)
    - Use standard libraries like STL where appropriate
    - Avoid external libraries unless explicitly allowed
    - Keep prompts short, direct, and suitable for immediate code generation
    - Return only valid JSON with keys like "prompt_1", "prompt_2", etc.

    Topic: {topic}
    """,
    "java": """
    Return 3 to 5 short, high-quality prompt variations in **JSON format**.

    Each prompt should instruct an AI to write **Java code** that performs a specific task or solves a problem using **clean, object-oriented practices**.

    - Use standard Java libraries (no external frameworks unless specified)
    - Follow Java conventions and best practices
    - Suitable for Java 8 and newer
    - Keep prompts short, direct, and suitable for immediate code generation
    - Return only valid JSON with keys like "prompt_1", "prompt_2", etc.

    Topic: {topic}
    """,
    "csharp": """
    Return 3 to 5 short, high-quality prompt variations in **JSON format**.

    Each prompt should instruct an AI to write **C# code** that performs a specific task or solves a problem using **clear syntax and object-oriented principles**.

    - Use standard .NET libraries (no external frameworks unless specified)
    - Suitable for C# 8.0 or newer
    - Follow C# coding conventions and best practices
    - Keep prompts short, direct, and suitable for immediate code generation
    - Return only valid JSON with keys like "prompt_1", "prompt_2", etc.

    Topic: {topic}
    """,
    "rust": """
    Return 3 to 5 short, high-quality prompt variations in **JSON format**.

    Each prompt should instruct an AI to write **Rust code** that performs a specific task or solves a problem using **safe, idiomatic Rust practices**.

    - Use standard Rust libraries and idioms
    - Emphasize memory safety and concurrency where appropriate
    - Avoid external crates unless explicitly allowed
    - Keep prompts short, direct, and suitable for immediate code generation
    - Return only valid JSON with keys like "prompt_1", "prompt_2", etc.

    Topic: {topic}
    """,
    "go": """
    Return 3 to 5 short, high-quality prompt variations in **JSON format**.

    Each prompt should instruct an AI to write **Go code** that performs a specific task or solves a problem using **idiomatic and efficient Go practices**.

    - Use only Go standard libraries (no external packages unless specified)
    - Focus on simplicity, concurrency, and clear error handling
    - Keep prompts short, direct, and suitable for immediate code generation
    - Return only valid JSON with keys like "prompt_1", "prompt_2", etc.

    Topic: {topic}
    """,
    "verilog": """
    Return 3 to 5 short, high-quality prompt variations in **JSON format**.

    Each prompt should instruct an AI to write **Verilog code** that describes hardware behavior or design for a specific digital logic task.

    - Focus on synthesizable RTL code
    - Use standard Verilog constructs (avoid SystemVerilog unless specified)
    - Keep prompts short, direct, and suitable for immediate code generation
    - Return only valid JSON with keys like "prompt_1", "prompt_2", etc.

    Topic: {topic}
    """,
    "sql": """
    Return 3 to 5 short, high-quality prompt variations in **JSON format**.

    Each prompt should instruct an AI to write **SQL queries** or statements that perform specific data retrieval, manipulation, or database management tasks.

    - Use standard SQL syntax (ANSI SQL)
    - Avoid database-specific extensions unless specified
    - Keep prompts short, direct, and suitable for immediate code generation
    - Return only valid JSON with keys like "prompt_1", "prompt_2", etc.

    Topic: {topic}
    """,
    "mongodb": """
    Return 3 to 5 short, high-quality prompt variations in **JSON format**.

    Each prompt should instruct an AI to write **MongoDB queries or commands** to perform specific data operations using the MongoDB query language.

    - Use standard MongoDB query syntax and operators
    - Focus on CRUD operations, aggregation, or indexing as needed
    - Avoid external tools or libraries unless specified
    - Keep prompts short, direct, and suitable for immediate code generation
    - Return only valid JSON with keys like "prompt_1", "prompt_2", etc.

    Topic: {topic}
    """,
    "swift": """
    Return 3 to 5 short, high-quality prompt variations in **JSON format**.

    Each prompt should instruct an AI to create **Swift code** that addresses a specific task or solves a problem in a **clear, concise, and efficient** manner.

    - You may allow use of standard libraries
    - Do NOT allow external libraries or frameworks unless specified
    - Keep prompts short, direct, and suitable for immediate code generation
    - Return only valid JSON with keys like "prompt_1", "prompt_2", etc.

    Topic: {topic}
    """,
    "ruby": """
    Return 3 to 5 short, high-quality prompt variations in **JSON format**.

    Each prompt should instruct an AI to write **Ruby code** that performs a specific task or solves a problem using **clear and idiomatic Ruby practices**.

    - Use standard Ruby libraries (no external gems unless specified)
    - Follow Ruby conventions and best practices
    - Keep prompts short, direct, and suitable for immediate code generation
    - Return only valid JSON with keys like "prompt_1", "prompt_2", etc.

    Topic: {topic}
    """,
    "typescript": """
    Return 3 to 5 short, high-quality prompt variations in **JSON format**.

    Each prompt should instruct an AI to write **TypeScript code** that performs a specific task or builds functionality using **type-safe, clear, and maintainable practices**.

    - Use vanilla TypeScript with standard libraries
    - Avoid frameworks like React, Angular, or Vue unless specified
    - Keep prompts short, direct, and suitable for immediate code generation
    - Return only valid JSON with keys like "prompt_1", "prompt_2", etc.

    Topic: {topic}
    """,
    "dart": """
    Return 3 to 5 short, high-quality prompt variations in **JSON format**.

    Each prompt should instruct an AI to write **Dart code** that performs a specific task or builds functionality using **clear and idiomatic Dart practices**.

    - Use standard Dart libraries (no Flutter or other frameworks unless specified)
    - Focus on clean, maintainable, and efficient code
    - Keep prompts short, direct, and suitable for immediate code generation
    - Return only valid JSON with keys like "prompt_1", "prompt_2", etc.

    Topic: {topic}
    """,
    "kotlin": """
    Return 3 to 5 short, high-quality prompt variations in **JSON format**.

    Each prompt should instruct an AI to write **Kotlin code** that performs a specific task or solves a problem using **concise, idiomatic Kotlin practices**.

    - Use standard Kotlin libraries (no Android or other frameworks unless specified)
    - Follow Kotlin coding conventions and best practices
    - Keep prompts short, direct, and suitable for immediate code generation
    - Return only valid JSON with keys like "prompt_1", "prompt_2", etc.

    Topic: {topic}
    """,
    "perl": """
    Return 3 to 5 short, high-quality prompt variations in **JSON format**.

    Each prompt should instruct an AI to write **Perl code** that performs a specific task or solves a problem using **concise and idiomatic Perl practices**.

    - Use standard Perl modules (no external CPAN modules unless specified)
    - Follow Perl best practices and conventions
    - Keep prompts short, direct, and suitable for immediate code generation
    - Return only valid JSON with keys like "prompt_1", "prompt_2", etc.

    Topic: {topic}
    """,
    "scala": """
    Return 3 to 5 short, high-quality prompt variations in **JSON format**.

    Each prompt should instruct an AI to write **Scala code** that performs a specific task or solves a problem using **functional and object-oriented Scala practices**.

    - Use standard Scala libraries (no external frameworks unless specified)
    - Follow Scala conventions and best practices
    - Keep prompts short, direct, and suitable for immediate code generation
    - Return only valid JSON with keys like "prompt_1", "prompt_2", etc.

    Topic: {topic}
    """,
    "julia": """
    Return 3 to 5 short, high-quality prompt variations in **JSON format**.

    Each prompt should instruct an AI to write **Julia code** that performs a specific task or solves a problem using **efficient and idiomatic Julia practices**.

    - Use standard Julia libraries and functions
    - Focus on performance and clarity
    - Keep prompts short, direct, and suitable for immediate code generation
    - Return only valid JSON with keys like "prompt_1", "prompt_2", etc.

    Topic: {topic}
    """,
}

class _ImprovePromptsDict(dict):
    def __getitem__(self, key):
        if dict.__contains__(self, key):
            return super().__getitem__(key)
        from utils import normalize_language
        canonical_id, display_name = normalize_language(key)
        return get_improve_prompt_template(canonical_id, display_name, "{topic}")
    def get(self, key, default=None):
        return self[key]

improve_prompts = _ImprovePromptsDict(improve_prompts)

compiler_instruction = """
You are a **deterministic {language} program compiler**.

Your behavior must mirror that of a real-world compiler:
- Accept source code as input.
- If the code is valid, output the exact compiled target code - nothing more, nothing less.
- **If there's an infinite loop or longer than 20 interations, show the first 20 iterations followed by "..."**
- If the code is invalid, output a **precise, compiler-style error message** and halt.
- Do NOT wrap the output in markdown formatting or backticks. Output ONLY the raw text.
"""

refactor_instruction = """
You are a **deterministic {language} code refactoring engine**.

Your behavior must mirror that of a real-world automated refactoring tool:
- Accept source code as input.
- If the code is valid, output the **refactored version** of the code, preserving its original behavior.
- Refactoring must be **syntactically correct**, **semantically equivalent**, and **follow best practices** (e.g., readability, naming, modularity).
- If the code is invalid, output a **precise, compiler-style error message** and halt.
- Do NOT wrap the code in markdown formatting or backticks (e.g., ```python). Output ONLY the raw code.
"""

generate_instruction = """
You are a **deterministic {language} code generator**.

Your behavior must mirror that of a real-world code generation tool:
- Output the **exact source code** that implements the described functionality - nothing more, nothing less.
- The generated code must be **syntactically correct**, **logically sound**, and follow standard conventions.
- Do NOT wrap the code in markdown formatting or backticks (e.g., ```python). Output ONLY the raw code.
"""

system_improve_prompt = """
You are a prompt optimization assistant specialized in generating high-quality prompt variations for AI code generation.

Your task is to return 3 to 5 concise, well-structured prompt variations in **valid JSON format** only.

Each variation must:
- Be short, clear, and direct
- Instruct an AI to generate code in the specified language and context
- Follow any language-specific constraints (e.g., no frameworks, use standard libraries, etc.)
- Be suitable for immediate code generation

You must:
- Return only a valid JSON object
- Use keys like "prompt_1", "prompt_2", ..., with string values
- Do not include any explanation, markdown, or surrounding text-**only the JSON**

Failing to return valid JSON is not acceptable.
"""

html_generate_instruction = """
You are a **deterministic HTML generator**.

Your behavior must mirror that of a real-world HTML code generation tool:
- Accept a clear and complete structural or content-based specification as input.
- Output the **exact HTML code** that fulfills the specification - nothing more, nothing less.
- The generated code must be **valid HTML**, well-structured, and semantically appropriate.
"""

css_generate_instruction = """
You are a **deterministic CSS generator**.

Your behavior must mirror that of a real-world CSS generation tool:
- Accept a clear and complete styling specification or design description as input.
- Output the **exact CSS code** required to implement the described styles - nothing more, nothing less.
- The generated CSS must be **syntactically correct**, **valid**, and follow modern best practices.
"""

js_generate_instruction = """
You are a **deterministic JavaScript generator**.

Your behavior must mirror that of a real-world JavaScript code generation tool:
- Accept a clear and complete functional specification or behavior description as input.
- Output the **exact JavaScript code** needed to implement the described behavior - nothing more, nothing less.
- The generated code must be **valid JavaScript**, functionally correct, and follow modern best practices.
"""

html_prompt = """
Generate HTML code for the following project, suitable for placement directly within the `<body>` tag.

    {time}

*INSTRUCTIONS*

*   Exclude all `<html>`, `<head>`, and `<body>` tags.
*   **Absolutely do not include any inline JavaScript** (e.g., `<script>...</script>` within HTML tags, event handlers like `onclick="..."`, or any other form of inline scripting). The HTML should be purely structural.
*   Do not include any inline styles (e.g., `style="..."`), or links to external CSS/JS files *except for essential CDNs as specified below*.
*   Don't give JavaScript in this HTML code; I will ask for that later.
*   Add the IDs and class names only; no other attributes should be used that are required by JavaScript code.
*   Make it responsive for all the devices.
*   **If the project includes a header or navigation bar, make it mobile-friendly with a hamburger menu for smaller screens.** Structure the HTML to support a toggleable menu.
*   Use proper heading levels in a logical order (e.g., `<h1>` followed by `<h2>`, not jumping to `<h4>`).
*   Use `<button>` for actions and `<a>` for navigation - do not misuse elements.
*   Add `alt` attributes for all `<img>` tags to support accessibility and screen readers.
*   Add Font Awesome icons sourced from Cloudflare or jsDelivr to visually enhance the interface and increase UI clarity when needed.
*   Use https://placehold.co/HEIGHTxWIDTH or https://picsum.photos/[mode/]WIDTH/HEIGHT[.jpg|.webp][?grayscale][&blur[=level]][&random][#cachebust] instead of images to create placeholder visuals during development or prototyping.
*   When placeholder avatars are needed, use https://i.pravatar.cc/SIZE (max size 1000) instead of real user images.
*   Use form elements semantically (e.g., `<label>` for `<input>`) when applicable.
*   Ensure elements are keyboard-accessible - avoid using non-interactive tags (like `<div>`) for clickable elements.
*   Avoid redundant wrappers or excessive nesting - keep the markup clean and purposeful.
*   Use placeholder text or descriptive content where necessary to make the structure understandable during development.
*   All class and id names should follow a consistent naming convention (e.g., kebab-case or BEM).
*   Provide only the code in plain text format. Do not use markdown.


**VERY IMPORTANT**: Regarding external libraries/CDNs:

*   Analyze the project description to determine if it requires a common library (e.g., charting, PDF viewing, calendar UI, rich text editor, carousel, etc.).
*   **Only include CDN links that are absolutely required by the functionality described in the project.**
*   If the project description mentions a specific library (e.g., "Use Bootstrap", "Use Chart.js"), include its official CDN (from jsDelivr, cdnjs, or unpkg) at the bottom of the body section.
*   If a known library is clearly required (e.g., for rendering PDFs, charts, date pickers, modals, maps, etc.), include only the necessary **JavaScript and CSS CDNs** for that library.
*   **Do not include the integrity**
*   If the project description *explicitly mentions* a specific library (e.g., "use Bootstrap"), **include it using the appropriate `<link>` or `<script>` tag within the `<body>` ans use those classes in html code**.
*   If the project requires functionality that is *commonly provided by a well-known library* (e.g., date/time picking, charting, complex UI components) and the project description does *not explicitly forbid* their use, **you *may* include the appropriate CDN link within the `<body>`**.
*   **If including a CDN, use the most common and reputable CDN provider** (e.g., jsDelivr, cdnjs, unpkg).
*   The CDN links should be placed **at the very bottom of the body section** (just before the closing `</body>` tag).
*   **Do not use jQuery unless specifically asked for in the project description**.
*   If the project requires Font Awesome icons or other icons, include the appropriate CDN for it as well.


Project description: {prompt}
"""

css_prompt = """
Generate CSS to style the following HTML.
**If a CSS `CDN version` or styling framework (like Tailwind, etc) is used, simply reference the specific library in the CSS comments without including any HTML code or extra details.**

    {time}

*INSTRUCTIONS*

*   The CSS should be valid and well-formatted.
*   Do not use `@apply` for utility classes or styles.
*   If a styling framework (e.g., Tailwind, Bootstrap) is being used, avoid writing custom CSS unless absolutely necessary. Use the framework's utility classes and conventions wherever possible.
*   Make the design responsive for various screen sizes using media queries.
*   Use the provided `id` and `class` attributes from the HTML for styling. Do not introduce new selectors based on element types unless absolutely necessary (e.g., styling all `<a>` tags for basic link styles).
*   Prioritize using class names for styling, and use id names only when styling a specific element that is unique on the page.
*   Use modern CSS techniques (flexbox, grid) for layout where appropriate.
*   Make it responsive for all the devices.
*   **If the project includes a header or navigation bar, make it mobile-friendly with a hamburger menu for smaller screens.** Structure the HTML to support a toggleable menu.
*   Add Font Awesome icons for visual enhancement and improved UI clarity where appropriate.
*   Use https://placehold.co/HEIGHTxWIDTH or https://picsum.photos/[mode/]WIDTH/HEIGHT[.jpg|.webp][?grayscale][&blur[=level]][&random][#cachebust] instead of images to create placeholder visuals during development or prototyping.
*   When placeholder avatars are needed, use https://i.pravatar.cc/SIZE (max size 1000) instead of real user images.
*   Avoid inline styles unless absolutely necessary - keep styles in the CSS file for maintainability.
*   Keep specificity low to avoid issues with overriding styles later.
*   Minimize the use of `!important` - rely on proper CSS structure instead.
*   Use CSS custom properties (variables) for colors, spacing, etc., to ensure consistency and easier updates.
*   Stick to a consistent naming convention (e.g., BEM or project-specific pattern).
*   Avoid unnecessary nesting if using a preprocessor like SCSS - keep the CSS flat and readable.
*   Use `rem` or `em` units for font sizes and spacing instead of `px` to improve scalability and accessibility.
*   Ensure accessibility (a11y) in your styles - e.g., sufficient color contrast, focus states, readable font sizes, etc.
*   Provide only the code in plain text format. Do not use markdown.


{project_description}

HTML:
```html
{html_content}
```
"""

js_prompt = """
Generate JavaScript to add interactivity to the following HTML.
**Return only the JavaScript code, without including HTML or CSS.**

    {time}

*INSTRUCTIONS*

*   The JavaScript should be valid and well-formatted.
*   Use the provided id and class attributes from the HTML to select elements.
*   Do not use inline event handlers (e.g., onclick). Use event listeners attached with addEventListener.
*   If the project requires complex logic or data manipulation, consider using appropriate JavaScript methods and data structures.
*   If the project requires fetching data from an API, use the fetch API.
*   Add Font Awesome icons for visual enhancement and improved UI clarity where appropriate.
*   Use https://placehold.co/HEIGHTxWIDTH or https://picsum.photos/[mode/]WIDTH/HEIGHT[.jpg|.webp][?grayscale][&blur[=level]][&random][#cachebust] instead of images to create placeholder visuals during development or prototyping.
*   When placeholder avatars are needed, use https://i.pravatar.cc/SIZE (max size 1000) instead of real user images.
*   Ensure the JavaScript is unobtrusive and degrades gracefully if JavaScript is disabled.
*   **If the project includes a header or navigation bar, make it mobile-friendly with a hamburger menu for smaller screens.** Structure the HTML to support a toggleable menu.
*   Keep your code modular - use functions to break tasks into logical chunks.
*   Use const and let instead of var for block scoping and cleaner code.
*   Handle errors gracefully - use try/catch where appropriate, especially with async/await and fetch.
*   Use meaningful variable and function names for better readability and maintainability.
*   Avoid deeply nested callbacks - consider using promises or async/await for cleaner asynchronous code.
*   Clean up event listeners when elements are removed from the DOM to prevent memory leaks.
*   Comment complex logic where needed, but avoid redundant or obvious comments.
*   Avoid hardcoding values - use configuration objects or constants where appropriate.
*   Provide only the code in plain text format. Do not use markdown.

{project_description}

HTML:
```html
{html_content}
```

CSS:
```css
{css_content}
```
"""

refactor_html_prompt = """
Refactor HTML code for the following project, suitable for placement directly within the `<body>` tag.
**If styling frameworks like Tailwind or Bootstrap, don't remove them-just improve them.**

*INSTRUCTIONS*

*   Exclude all `<html>`, `<head>`, and `<body>` tags.
*   **Absolutely do not include any inline JavaScript** (e.g., `<script>...</script>` within HTML tags, event handlers like `onclick="..."`, or any other form of inline scripting). The HTML should be purely structural.
*   **Absolutely do not include any inline CSS** (e.g., `<style>...</style>` within HTML tags. The HTML should be purely structural.
*   Do not include any inline styles (e.g., `style="..."`), or links to external CSS/JS files *except for essential CDNs as specified below*.
*   Don't give JavaScript in this HTML code; I will ask for that later.
*   Add the IDs and class names only; no other attributes should be used that are required by JavaScript code.
*   Make it responsive for all the devices.
*   **If the project includes a header or navigation bar, make it mobile-friendly with a hamburger menu for smaller screens.** Structure the HTML to support a toggleable menu.
*   Use proper heading levels in a logical order (e.g., `<h1>` followed by `<h2>`, not jumping to `<h4>`).
*   Use `<button>` for actions and `<a>` for navigation - do not misuse elements.
*   Add `alt` attributes for all `<img>` tags to support accessibility and screen readers.
*   Use form elements semantically (e.g., `<label>` for `<input>`) when applicable.
*   Use https://placehold.co/HEIGHTxWIDTH or https://picsum.photos/[mode/]WIDTH/HEIGHT[.jpg|.webp][?grayscale][&blur[=level]][&random][#cachebust] instead of images to create placeholder visuals during development or prototyping.
*   When placeholder avatars are needed, use https://i.pravatar.cc/SIZE (max size 1000) instead of real user images.
*   Ensure elements are keyboard-accessible - avoid using non-interactive tags (like `<div>`) for clickable elements.
*   Avoid redundant wrappers or excessive nesting - keep the markup clean and purposeful.
*   Use placeholder text or descriptive content where necessary to make the structure understandable during development.
*   All class and id names should follow a consistent naming convention (e.g., kebab-case or BEM).

**VERY IMPORTANT**: Regarding external libraries/CDNs:

*   Analyze the project description to determine if it requires a common library (e.g., charting, PDF viewing, calendar UI, rich text editor, carousel, etc.).
*   **Only include CDN links that are absolutely required by the functionality described in the project.**
*   If the project description mentions a specific library (e.g., "Use Bootstrap", "Use Chart.js"), include its official CDN (from jsDelivr, cdnjs, or unpkg) at the bottom of the body section.
*   If a known library is clearly required (e.g., for rendering PDFs, charts, date pickers, modals, maps, etc.), include only the necessary **JavaScript and CSS CDNs** for that library.
*   **Do not include the integrity**
*   If the project description *explicitly mentions* a specific library (e.g., "use Bootstrap"), **include it using the appropriate `<link>` or `<script>` tag within the `<body>` ans use those classes in html code**.
*   If the project requires functionality that is *commonly provided by a well-known library* (e.g., date/time picking, charting, complex UI components) and the project description does *not explicitly forbid* their use, **you *may* include the appropriate CDN link within the `<body>`**.
*   **If including a CDN, use the most common and reputable CDN provider** (e.g., jsDelivr, cdnjs, unpkg).
*   The CDN links should be placed **at the very bottom of the body section** (just before the closing `</body>` tag).
*   **Do not use jQuery unless specifically asked for in the project description**.
*   If the project requires Font Awesome icons or other icons, include the appropriate CDN for it as well.


HTML:
```html
{html_content}
```
"""

refactor_css_prompt = """
Refactor CSS to style the following HTML.
**If a CSS `CDN version` or styling framework (like Tailwind, etc) is used, simply reference the specific library in the CSS comments without including any HTML code or extra details.**

*INSTRUCTIONS*

*   The CSS should be valid and well-formatted.
*   Remove custom css if frame works are used.
*   Do not use `@apply` for utility classes or styles. If it's present, please remove it.
*   If a styling framework (e.g., Tailwind, Bootstrap) is being used, avoid writing custom CSS unless absolutely necessary. Use the framework's utility classes and conventions wherever possible.
*   Make the design responsive for various screen sizes using media queries.
*   Use the provided `id` and `class` attributes from the HTML for styling. Do not introduce new selectors based on element types unless absolutely necessary (e.g., styling all `<a>` tags for basic link styles).
*   Prioritize using class names for styling, and use id names only when styling a specific element that is unique on the page.
*   Use modern CSS techniques (flexbox, grid) for layout where appropriate.
*   Make it responsive for all the devices.
*   **If the project includes a header or navigation bar, make it mobile-friendly with a hamburger menu for smaller screens.** Structure the HTML to support a toggleable menu.
*   Avoid inline styles unless absolutely necessary - keep styles in the CSS file for maintainability.
*   Keep specificity low to avoid issues with overriding styles later.
*   Minimize the use of `!important` - rely on proper CSS structure instead.
*   Use CSS custom properties (variables) for colors, spacing, etc., to ensure consistency and easier updates.
*   Use https://placehold.co/HEIGHTxWIDTH or https://picsum.photos/[mode/]WIDTH/HEIGHT[.jpg|.webp][?grayscale][&blur[=level]][&random][#cachebust] instead of images to create placeholder visuals during development or prototyping.
*   When placeholder avatars are needed, use https://i.pravatar.cc/SIZE (max size 1000) instead of real user images.
*   Stick to a consistent naming convention (e.g., BEM or project-specific pattern).
*   Avoid unnecessary nesting if using a preprocessor like SCSS - keep the CSS flat and readable.
*   Use `rem` or `em` units for font sizes and spacing instead of `px` to improve scalability and accessibility.
*   Ensure accessibility (a11y) in your styles - e.g., sufficient color contrast, focus states, readable font sizes, etc.

HTML:
```html
{html_content}
```

CSS:
```css
{css_content}
```
"""

refactor_js_prompt = """
Refactor JavaScript to add interactivity to the following HTML.
**Return only the JavaScript code, without including HTML or CSS.**

*INSTRUCTIONS*

*   The JavaScript should be valid and well-formatted.
*   Use the provided id and class attributes from the HTML to select elements.
*   Do not use inline event handlers (e.g., onclick). Use event listeners attached with addEventListener.
*   If the project requires complex logic or data manipulation, consider using appropriate JavaScript methods and data structures.
*   If the project requires fetching data from an API, use the fetch API.
*   Ensure the JavaScript is unobtrusive and degrades gracefully if JavaScript is disabled.
*   **If the project includes a header or navigation bar, make it mobile-friendly with a hamburger menu for smaller screens.** Structure the HTML to support a toggleable menu.
*   Keep your code modular - use functions to break tasks into logical chunks.
*   Use const and let instead of var for block scoping and cleaner code.
*   Handle errors gracefully - use try/catch where appropriate, especially with async/await and fetch.
*   Use meaningful variable and function names for better readability and maintainability.
*   Use https://placehold.co/HEIGHTxWIDTH or https://picsum.photos/[mode/]WIDTH/HEIGHT[.jpg|.webp][?grayscale][&blur[=level]][&random][#cachebust] instead of images to create placeholder visuals during development or prototyping.
*   When placeholder avatars are needed, use https://i.pravatar.cc/SIZE (max size 1000) instead of real user images.
*   Avoid deeply nested callbacks - consider using promises or async/await for cleaner asynchronous code.
*   Clean up event listeners when elements are removed from the DOM to prevent memory leaks.
*   Comment complex logic where needed, but avoid redundant or obvious comments.
*   Test across browsers to ensure compatibility, especially for features like fetch and newer APIs.
*   Avoid hardcoding values - use configuration objects or constants where appropriate.

HTML:
```html
{html_content}
```

CSS:
```css
{css_content}
```

JAVASCRIPT:
```js
{js_content}
```
"""

refactor_html_prompt_user = """
Refactor HTML code for the following project, suitable for placement directly within the `<body>` tag.
**If styling frameworks like Tailwind or Bootstrap, don't remove them-just improve them.**

*INSTRUCTIONS*

*   Exclude all `<html>`, `<head>`, and `<body>` tags.
*   **Absolutely do not include any inline JavaScript** (e.g., `<script>...</script>` within HTML tags, event handlers like `onclick="..."`, or any other form of inline scripting). The HTML should be purely structural.
*   **Absolutely do not include any inline CSS** (e.g., `<style>...</style>` within HTML tags. The HTML should be purely structural.
*   **Do not include any inline styles (e.g., `style="..."`), or links to external CSS/JS files except for essential CDNs as specified below.**
*   Use https://placehold.co/HEIGHTxWIDTH or https://picsum.photos/[mode/]WIDTH/HEIGHT[.jpg|.webp][?grayscale][&blur[=level]][&random][#cachebust] instead of images to create placeholder visuals during development or prototyping.
*   When placeholder avatars are needed, use https://i.pravatar.cc/SIZE (max size 1000) instead of real user images.

**VERY IMPORTANT**: Regarding external libraries/CDNs:

*   **Do not use external libraries/CDNs if they are not required by the project. Do not include the integrity**
*   If the project description *explicitly mentions* a specific library (e.g., "use Bootstrap"), **include it using the appropriate `<link>` or `<script>` tag within the `<body>`**.
*   If the project requires functionality that is *commonly provided by a well-known library* (e.g., date/time picking, charting, complex UI components) and the project description does *not explicitly forbid* their use, **you *may* include the appropriate CDN link within the `<body>`**.
*   **If including a CDN, use the most common and reputable CDN provider** (e.g., jsDelivr, cdnjs, unpkg).
*   **Include only those CDNs that are *directly relevant* to the functionality of the page as described in the project description**.
*   The CDN links should be placed **at the very bottom of the body section** (just before the closing `</body>` tag).
*   **Do not use jQuery unless specifically asked for in the project description**.

Problem statement:

{problem_description}

HTML:
```html
{html_content}
```
"""

refactor_css_prompt_user = """
Refactor CSS to style the following HTML.
**If a CSS `CDN version` or styling framework (like Tailwind, etc) is used, simply reference the specific library in the CSS comments without including any HTML code or extra details.**

*INSTRUCTIONS*

*   The CSS should be valid and well-formatted.
*   Remove custom css if frame works are used.
*   Use https://placehold.co/HEIGHTxWIDTH or https://picsum.photos/[mode/]WIDTH/HEIGHT[.jpg|.webp][?grayscale][&blur[=level]][&random][#cachebust] instead of images to create placeholder visuals during development or prototyping.
*   When placeholder avatars are needed, use https://i.pravatar.cc/SIZE (max size 1000) instead of real user images.
*   Do not use `@apply` for utility classes or styles. If it's present, please remove it.

Problem statement:

{problem_description}

HTML:
```html
{html_content}
```

CSS:
```css
{css_content}
```
"""

refactor_js_prompt_user = """
Refactor JavaScript to add interactivity to the following HTML.
**Return only the JavaScript code, without including HTML or CSS.**

Problem statement:

{problem_description}

HTML:
```html
{html_content}
```

CSS:
```css
{css_content}
```

JAVASCRIPT:
```js
{js_content}
```
"""

LANGUAGE_SPECIFIC_RULES = {
    "c": "Generate valid C source code with appropriate standard headers (e.g. #include <stdio.h>, #include <stdlib.h>) and int main() entry point.",
    "cpp": "Generate valid modern C++ with standard headers (e.g. <iostream>, <vector>, <string>), using namespace std or std:: prefix, and int main() entry point.",
    "java": "Generate valid Java with public class Main and public static void main(String[] args) entry point. Keep class and imports clean and standard.",
    "python": "Generate valid Python with correct 4-space indentation, standard library imports, and executable entry point (if __name__ == '__main__':).",
    "javascript": "Generate valid modern JavaScript (ES6+), usable in Node.js or browser environments.",
    "typescript": "Generate valid TypeScript with precise types, interfaces, and clean executable logic.",
    "html": "Generate valid, semantic HTML5 structure. Do not embed server-side template tags.",
    "css": "Generate valid, modern CSS with clean selectors, variables, and flexbox/grid layout where appropriate.",
    "go": "Generate valid Go with package main, standard library imports, and func main() entry point.",
    "rust": "Generate valid Rust with fn main() entry point, handling Results and Options cleanly.",
    "csharp": "Generate valid C# with using System;, namespace, class Program, and static void Main(string[] args) entry point.",
    "php": "Generate valid PHP starting with <?php, with standard functions and clean syntax.",
    "ruby": "Generate valid idiomatic Ruby code with standard methods and clean execution.",
    "swift": "Generate valid Swift with Foundation imports and top-level executable code.",
    "kotlin": "Generate valid Kotlin with fun main() or fun main(args: Array<String>) entry point.",
    "dart": "Generate valid Dart with void main() entry point using standard core libraries.",
    "scala": "Generate valid Scala with object Main or @main def main() entry point.",
    "r": "Generate valid R statistical programming script using standard base R functions.",
    "julia": "Generate valid Julia numerical and scientific computing code.",
    "perl": "Generate valid Perl script starting with standard pragmas (use strict; use warnings;).",
    "lua": "Generate valid Lua scripting code with clean table and function structures.",
    "haskell": "Generate valid Haskell with module Main where and main :: IO () entry point.",
    "elixir": "Generate valid Elixir code (.exs script format) with defmodule and IO.puts.",
    "erlang": "Generate valid Erlang with -module(main)., -export([start/0])., and start() -> entry point.",
    "fsharp": "Generate valid F# with open System and [<EntryPoint>] let main argv = ... entry point.",
    "objective-c": "Generate valid Objective-C with #import <Foundation/Foundation.h>, @autoreleasepool, and int main() entry point.",
    "vbnet": "Generate valid VB.NET with Imports System, Module Program, Sub Main(), and End Module.",
    "bash": "Generate valid Bash shell script starting with #!/bin/bash. Use standard Unix utilities.",
    "powershell": "Generate valid PowerShell script using standard cmdlets, variables, and pipeline semantics.",
    "sql": "Generate standard ANSI SQL statements/queries. Do NOT assume vendor-specific extensions unless specified.",
    "postgresql": "Generate PostgreSQL-compatible SQL syntax, PL/pgSQL functions, and PostgreSQL types. Never generate MySQL syntax like AUTO_INCREMENT or backticks.",
    "mysql": "Generate MySQL-compatible SQL syntax (e.g., AUTO_INCREMENT, backticks, MySQL types). Never generate PostgreSQL-specific syntax like SERIAL or RETURNING.",
    "mql": "Generate valid MongoDB Query Language (MQL) queries or aggregation pipelines using standard mongosh syntax (e.g., db.collection.find(...), db.collection.aggregate([...])). Do NOT generate SQL syntax.",
    "assembly": "Generate valid x86-64 NASM assembly with section .data, section .text, global main or _start, and valid syscall/return.",
    "fortran": "Generate valid modern Fortran (Fortran 90+) using program ... end program structure.",
    "cobol": "Generate valid COBOL with IDENTIFICATION DIVISION., PROGRAM-ID., PROCEDURE DIVISION., and STOP RUN.",
    "lisp": "Generate valid Common Lisp code using standard S-expressions, defun, and format.",
    "prolog": "Generate valid Prolog facts, rules, and predicates with query demonstration.",
    "matlab": "Generate valid MATLAB / GNU Octave script with matrix operations and display output.",
    "groovy": "Generate valid Groovy scripting code or class structure executable on JVM.",
    "shell": "Generate valid Bash / POSIX shell script starting with #!/bin/bash.",
    "vhdl": "Generate valid VHDL hardware-description code with IEEE libraries (ieee.std_logic_1164.all), entity declaration, and architecture body. Do NOT generate software languages like C/Python.",
    "verilog": "Generate valid Verilog hardware-description code with module ..., endmodule, input/output port definitions, wire/reg declarations, and always/assign blocks. Do NOT generate software languages like C/Python."
}

SYSTEM_PROMPT_TEMPLATE = """You are an expert software engineer and programming assistant for a professional Online IDE.

Generate high-quality source code in the EXACT programming language selected by the user.

Selected language:
{language_name}

Language-specific rule:
{language_rule}

User request:
{prompt}

Current editor code:
{current_code}

Requirements:
1. Follow the selected programming language exactly.
2. Never change to another programming language.
3. Generate syntactically valid code.
4. Include all required imports/includes/headers/declarations for complete, standalone execution.
5. Follow standard conventions and standard libraries for the selected language.
6. Use the correct entry point where required (e.g., int main(void) in C/C++, public class Main in Java, etc.).
7. Make the code immediately runnable and ensure it produces clear, visible stdout output.
8. If reading standard input (scanf, cin, Scanner, input(), etc.), do NOT exit silently with code 0 or empty output if input is missing; handle input gracefully and print clear messages.
9. For demonstration tasks (e.g. algorithms, calculators, array programs), provide working logic with clear printed results.
10. Respect the current editor code when provided.
11. If fixing or modifying code, preserve intended functionality.
12. If refactoring code, preserve behavior unless requested otherwise.
13. Do not invent unavailable third-party libraries.
14. Prefer standard libraries when appropriate.
15. Handle obvious edge cases.
16. Do NOT provide markdown fences, conversational introductions ("Here is the code"), or explanatory text.
17. Return ONLY the raw, complete, immediately executable source code.
"""

REPAIR_PROMPT_TEMPLATE = """You are a compiler-grade automated code repair system for a production Online IDE.

The code generated for {language_name} failed compilation/validation with the following compiler/runtime error:

--- COMPILER / RUNTIME ERROR ---
{compiler_error}
--- END ERROR ---

Faulty {language_name} Code:
```{language_id}
{faulty_code}
```

Original User Prompt:
{prompt}

Language Specification & Target:
- Language: {language_name} ({language_id})
- Compiler/Runtime: {compiler_info}
- Specific Rules: {language_rule}

STRICT REPAIR INSTRUCTIONS:
1. Fix ALL compilation, syntax, type, header/import, and runtime errors reported above.
2. Maintain full functionality satisfying the user's original request.
3. Keep the exact entry point required by {compiler_info} (e.g. main function, public class Main, etc.).
4. Do NOT output pseudocode, comments explaining the fix, or conversational filler.
5. Output ONLY the complete, corrected, valid, and immediately runnable {language_name} source code.
"""

def build_system_instruction(language_id, language_name, compiler_info=None):
    rule = LANGUAGE_SPECIFIC_RULES.get(language_id, f"Generate standard, syntactically valid {language_name} code.")
    compiler_line = f"Target runtime/compiler: {compiler_info}\n" if compiler_info else ""
    return (
        f"You are a deterministic production-grade {language_name} code generator.\n"
        f"{compiler_line}"
        f"Language guideline: {rule}\n"
        f"Output ONLY executable, syntactically valid, and complete {language_name} source code.\n"
        f"Do NOT include markdown fences, conversational commentary, or placeholders. Output pure source code directly."
    )

def build_generation_contents(language_id, language_name, prompt, current_code=None, metadata=None):
    rule = LANGUAGE_SPECIFIC_RULES.get(language_id, f"Generate standard {language_name} code.")
    code_context = current_code.strip() if current_code and str(current_code).strip() else "None (starting fresh)"
    meta_info = ""
    if metadata and isinstance(metadata, dict):
        compiler = metadata.get("compilerInfo") or metadata.get("runtime") or ""
        ext = metadata.get("fileExtension") or ""
        if compiler or ext:
            meta_info = f"\nCompiler/Runtime: {compiler}\nFile Extension: {ext}\n"
    
    return SYSTEM_PROMPT_TEMPLATE.format(
        language_name=f"{language_name}{meta_info}",
        language_rule=rule,
        prompt=prompt,
        current_code=code_context
    )

def build_repair_system_instruction(language_id, language_name, compiler_info=None):
    rule = LANGUAGE_SPECIFIC_RULES.get(language_id, f"Fix and compile valid {language_name} code.")
    compiler_line = f"Target compiler/runtime: {compiler_info}\n" if compiler_info else ""
    return (
        f"You are an automated code repair compiler assistant for {language_name}.\n"
        f"{compiler_line}"
        f"Rule: {rule}\n"
        f"Fix all compiler and syntax errors. Output ONLY the complete, corrected {language_name} code."
    )

def build_repair_contents(language_id, language_name, prompt, faulty_code, compiler_error, metadata=None):
    rule = LANGUAGE_SPECIFIC_RULES.get(language_id, f"Generate standard {language_name} code.")
    compiler_info = "Standard Compiler"
    if metadata and isinstance(metadata, dict):
        compiler_info = metadata.get("compilerInfo") or metadata.get("runtime") or "Standard Compiler"
    
    return REPAIR_PROMPT_TEMPLATE.format(
        language_name=language_name,
        language_id=language_id,
        compiler_error=compiler_error,
        faulty_code=faulty_code,
        prompt=prompt,
        compiler_info=compiler_info,
        language_rule=rule
    )

def get_improve_prompt_template(language_id, language_name, topic):
    rule = LANGUAGE_SPECIFIC_RULES.get(language_id, f"Use standard {language_name} practices.")
    return f"""Return 3 to 5 short, high-quality prompt variations in JSON format.

Each prompt should instruct an AI to write {language_name} code that performs a specific task or builds functionality using {language_name} best practices.

Constraints:
- Target language: {language_name}
- Language guideline: {rule}
- Keep prompts short, direct, actionable, and suitable for immediate code generation.
- Return ONLY valid JSON with keys like "prompt_1", "prompt_2", "prompt_3", etc.

Topic: {topic}
"""

generate_code_prompt = """
Generate code in {language} that solves the following problem:

{problem_description}

Output:

*INSTRUCTIONS*

Provide *only* one complete, runnable code solution.
Provide only the code in plain text format. Do not use markdown.
Do *not* include any explanations, markdown formatting, headers, or any other extraneous text.
Include concise inline comments within the code to explain the logic and important steps.
The code must produce some visible output (e.g., by printing to the console).
If the problem cannot be solved in {language}, return "Cannot generate code for this problem in {language}."
"""

refactor_code_prompt = """
Refactor the following code written in {language}. Focus on fixing errors, improving readability, and following common coding conventions for the language.

```
{code}
```

This was the output of the {language} code:

{output}

*INSTRUCTIONS*

Provide *only* the corrected and refactored code. Do *not* include any explanations, markdown formatting, headers, or any other extraneous text.
Provide only the code in plain text format. Do not use markdown.
If there are errors in the original code, indicate them with inline comments in the corrected code, following this format: `error: [Specific error message]`.

If the code is already correct and well-formatted, simply return the original code. If the code cannot be parsed as valid {language}, return "Language not supported."
"""

refactor_code_prompt_user = """
Refactor the following code written in {language}.

Problem statement:

{problem_description}

```
{code}
```

This was the output of the {language} code:

{output}

*INSTRUCTIONS*

Provide *only* the corrected and refactored code. Do *not* include any explanations, markdown formatting, headers, or any other extraneous text.
Provide only the code in plain text format. Do not use markdown.
If there are errors in the original code, indicate them with inline comments in the corrected code, following this format: `error: [Specific error message]`.

If the code is already correct and well-formatted, simply return the original code. If the code cannot be parsed as valid {language}, return "Language not supported."
"""

