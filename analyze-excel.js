const xlsx = require('xlsx');

const wb = xlsx.readFile('Weekly Inventory.xlsx');

console.log('=== Sheet Names ===');
console.log(wb.SheetNames);
console.log('Total Sheets:', wb.SheetNames.length);

wb.SheetNames.forEach((name, idx) => {
    const ws = wb.Sheets[name];
    const range = xlsx.utils.decode_range(ws['!ref'] || 'A1');
    console.log('\n=== Sheet ' + (idx+1) + ': ' + name + ' ===');
    console.log('Rows: ' + (range.e.r - range.s.r + 1) + ', Cols: ' + (range.e.c - range.s.c + 1));
    
    // Get first 3 rows to understand structure
    const data = xlsx.utils.sheet_to_json(ws, { header: 1, range: 0 });
    console.log('--- Headers/First Rows ---');
    for (let i = 0; i < Math.min(3, data.length); i++) {
        const row = data[i];
        if (row && row.length > 0) {
            console.log('Row ' + (i+1) + ':', row.slice(0, 15).join(' | '));
        }
    }
});
