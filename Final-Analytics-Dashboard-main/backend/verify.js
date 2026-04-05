var XLSX = require('xlsx');
var wb = XLSX.readFile('../sample-data/Copy of Over All Zoho + Dialer.xlsx');
var dialer = XLSX.utils.sheet_to_json(wb.Sheets['Dialer Dump'], { defval: '' });

// Current list gives 7064, need 7052 (diff = 12)
var ALL_INACTIVE = ['ATC','NOANS','RTOUT','RCBUS','INC','NRCHB','NETWK','SYFAL','QMISS','UNDIS','CLDRP','NWTOO','CHISS','HUSAG','CREJT','POTr'];

// Count each code
var codeCounts = {};
dialer.forEach(function(r){
  var dc = r['Disposition Code']||'';
  if (ALL_INACTIVE.indexOf(dc) !== -1) {
    codeCounts[dc] = (codeCounts[dc]||0)+1;
  }
});
console.log('Counts per code:', JSON.stringify(codeCounts));
console.log('Total:', Object.values(codeCounts).reduce(function(a,b){return a+b;},0));

// CLDRP=1, NWTOO=2, HUSAG=1, CREJT=7, CHISS=6, POTr=12
// If we remove POTr(12): 7064-12=7052! YES!
var WITHOUT_POTr = ['ATC','NOANS','RTOUT','RCBUS','INC','NRCHB','NETWK','SYFAL','QMISS','UNDIS','CLDRP','NWTOO','CHISS','HUSAG','CREJT'];
var count_without_POTr = 0;
dialer.forEach(function(r){
  if (WITHOUT_POTr.indexOf(r['Disposition Code']) !== -1) count_without_POTr++;
});
console.log('\nWithout POTr:', count_without_POTr, '  expected: 7052');

// Verify: 7052/315 = 22.4
console.log('7052/315 =', (7052/315).toFixed(1));
console.log(count_without_POTr+'/315 =', (count_without_POTr/315).toFixed(1));
