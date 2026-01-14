const xlsx = require('xlsx');

const wb = xlsx.readFile('Weekly Inventory.xlsx');

// Analyze key sheets in detail
const keySheets = ['MasterSheet', 'CK', 'INVENTORY', 'SALES MIX', 'COSTING SUMMARY', 'COSTING', 'Sample'];

keySheets.forEach(sheetName => {
    const ws = wb.Sheets[sheetName];
    if (!ws) return;
    
    console.log('\n' + '='.repeat(80));
    console.log('SHEET: ' + sheetName);
    console.log('='.repeat(80));
    
    const data = xlsx.utils.sheet_to_json(ws, { header: 1 });
    
    // Show first 15 rows with all columns
    console.log('--- First 15 rows (detailed) ---');
    for (let i = 0; i < Math.min(15, data.length); i++) {
        const row = data[i];
        if (row && row.length > 0) {
            // Filter out empty cells and show meaningful data
            const filtered = row.map((cell, idx) => {
                if (cell === undefined || cell === null || cell === '') return null;
                return 'Col' + idx + ':' + String(cell).substring(0, 30);
            }).filter(x => x !== null);
            if (filtered.length > 0) {
                console.log('Row ' + (i+1) + ': ' + filtered.join(' | '));
            }
        }
    }
});

// Analyze a sample Manual sheet structure
console.log('\n' + '='.repeat(80));
console.log('MANUAL SHEET STRUCTURE (Sample: Popcorn Chicken)');
console.log('='.repeat(80));

const manualWs = wb.Sheets['Popcorn Chicken'];
if (manualWs) {
    const data = xlsx.utils.sheet_to_json(manualWs, { header: 1 });
    for (let i = 0; i < Math.min(25, data.length); i++) {
        const row = data[i];
        if (row && row.length > 0) {
            const filtered = row.map((cell, idx) => {
                if (cell === undefined || cell === null || cell === '') return null;
                return 'C' + idx + ':' + String(cell).substring(0, 25);
            }).filter(x => x !== null);
            if (filtered.length > 0) {
                console.log('R' + (i+1) + ': ' + filtered.join(' | '));
            }
        }
    }
}
