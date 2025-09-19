const fs = require('fs');
const { PrismaClient } = require('@prisma/client');

// Mock the service functionality
async function testCsvImport() {
  const prisma = new PrismaClient();
  
  try {
    // Read the test CSV file
    const csvContent = fs.readFileSync('test-guests.csv', 'utf8');
    console.log('CSV Content:');
    console.log(csvContent);
    console.log('\n---\n');
    
    // Parse CSV manually for testing
    const lines = csvContent.trim().split('\n');
    const headers = lines[0].split(',');
    const rows = lines.slice(1);
    
    console.log('Headers:', headers);
    console.log('Rows:', rows.length);
    
    // Test validation
    const errors = [];
    const validRows = [];
    
    rows.forEach((row, index) => {
      const values = row.split(',');
      const rowData = {};
      headers.forEach((header, i) => {
        rowData[header] = values[i] || '';
      });
      
      console.log(`Row ${index + 2}:`, rowData);
      
      // Validate email
      if (!rowData.email || !rowData.email.includes('@')) {
        errors.push({
          row: index + 2,
          message: 'Invalid email format'
        });
      } else {
        validRows.push(rowData);
      }
    });
    
    console.log('\nValidation Results:');
    console.log('Valid rows:', validRows.length);
    console.log('Errors:', errors.length);
    errors.forEach(error => console.log(`  Row ${error.row}: ${error.message}`));
    
    // Test dry run summary
    const summary = {
      created: validRows.length,
      updated: 0,
      skipped: errors.length,
      errors: errors,
      dryRun: true
    };
    
    console.log('\nDry Run Summary:');
    console.log(JSON.stringify(summary, null, 2));
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

testCsvImport();



