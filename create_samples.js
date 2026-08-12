const fs = require('fs');
const path = require('path');

const samples = {
    'assembly.asm': 'section .data\n    msg db "Hello, World!", 0xa\n    len equ $ - msg\nsection .text\n    global _start\n_start:\n    mov eax, 4\n    mov ebx, 1\n    mov ecx, msg\n    mov edx, len\n    int 0x80\n    mov eax, 1\n    mov ebx, 0\n    int 0x80\n',
    'bash.sh': 'echo "Hello, World!"\n',
    'cobol.cbl': '       IDENTIFICATION DIVISION.\n       PROGRAM-ID. HELLO-WORLD.\n       PROCEDURE DIVISION.\n           DISPLAY "Hello, World!".\n           STOP RUN.\n',
    'elixir.exs': 'IO.puts "Hello, World!"\n',
    'erlang.erl': '-module(main).\n-export([start/0]).\n\nstart() ->\n    io:format("Hello, World!~n").\n',
    'fsharp.fs': 'printfn "Hello, World!"\n',
    'fortran.f90': 'program hello\n  print *, "Hello, World!"\nend program hello\n',
    'groovy.groovy': 'println "Hello, World!"\n',
    'haskell.hs': 'main :: IO ()\nmain = putStrLn "Hello, World!"\n',
    'lisp.lisp': '(format t "Hello, World!~%")\n',
    'lua.lua': 'print("Hello, World!")\n',
    'matlab.m': 'disp("Hello, World!")\n',
    'mql.js': 'print("Hello, World!")\n',
    'mysql.sql': 'SELECT "Hello, World!";\n',
    'objective-c.m': '#import <Foundation/Foundation.h>\n\nint main(int argc, const char * argv[]) {\n    @autoreleasepool {\n        NSLog(@"Hello, World!");\n    }\n    return 0;\n}\n',
    'php.php': '<?php\n  echo "Hello, World!";\n?>\n',
    'postgresql.sql': 'SELECT \'Hello, World!\';\n',
    'prolog.pl': 'main :- write(\'Hello, World!\'), nl, halt.\n',
    'powershell.ps1': 'Write-Output "Hello, World!"\n',
    'r.R': 'print("Hello, World!")\n',
    'vbnet.vb': 'Module Hello\n    Sub Main()\n        Console.WriteLine("Hello, World!")\n    End Sub\nEnd Module\n',
    'verilog.v': 'module main;\n  initial begin\n    $display("Hello, World!");\n    $finish;\n  end\nendmodule\n',
    'vhdl.vhd': 'library ieee;\nuse ieee.std_logic_1164.all;\n\nentity main is\nend main;\n\narchitecture behavior of main is\nbegin\n    process\n    begin\n        report "Hello, World!";\n        wait;\n    end process;\nend behavior;\n'
};

const dir = path.join(__dirname, 'frontend', 'src', 'samples');
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

for (const [file, code] of Object.entries(samples)) {
    fs.writeFileSync(path.join(dir, file), code);
}
console.log('Sample files created.');
