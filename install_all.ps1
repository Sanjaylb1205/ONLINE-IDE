$ErrorActionPreference = "SilentlyContinue"

Write-Host "Adding scoop buckets..."
scoop bucket add extras
scoop bucket add java
scoop bucket add versions

$packages = @(
    "java/openjdk",
    "julia",
    "kotlin",
    "sbcl",
    "octave",
    "mongosh",
    "mysql",
    "perl",
    "php",
    "postgresql",
    "swi-prolog",
    "pwsh",
    "python",
    "r",
    "ruby",
    "rust",
    "scala",
    "sqlite",
    "swift",
    "iverilog",
    "ghdl",
    "gcc",
    "groovy"
)

foreach ($pkg in $packages) {
    Write-Host "Installing $pkg..."
    scoop install $pkg
}

Write-Host "Installing TypeScript globally..."
npm install -g typescript

Write-Host "Installation process completed."
