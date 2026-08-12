const env = { ...process.env, PATH: 'C:\\Strawberry\\perl\\bin' };
console.log(Object.keys(env).filter(k => k.toLowerCase() === 'path'));