import { getArivuAIResponse } from './src/components/AI/arivuModel.js';

async function testQuery(message) {
    console.log(`\n==========================================`);
    console.log(`QUERY: "${message}"`);
    console.log(`==========================================`);
    const response = await getArivuAIResponse(message);
    const hasPython = response.output.includes('```python');
    console.log(`Has Python block: ${hasPython ? '❌ YES (bad)' : '✅ NO (good)'}`);
    console.log(`Source: ${response.source}`);
    console.log(`Output:\n${response.output.slice(0, 350)}`);
}

async function runTests() {
    await testQuery("create a for loop in hindi");
    await testQuery("create a while loop in hindi");
    await testQuery("create a function in tamil");
    await testQuery("create a for loop in english");
}

runTests();
