const ExcelJS = require('exceljs');
const path = require('path');

async function createSampleExcel() {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Users');
    
    worksheet.columns = [
        { header: 'Username', key: 'username', width: 20 },
        { header: 'Email', key: 'email', width: 30 }
    ];
    
    worksheet.addRows([
        { username: 'user1', email: 'user1@example.com' },
        { username: 'user2', email: 'user2@example.com' },
        { username: 'new_member', email: 'member@testmail.com' }
    ]);
    
    const filePath = path.join(__dirname, 'uploads', 'user.xlsx');
    await workbook.xlsx.writeFile(filePath);
    console.log(`Sample Excel file created at: ${filePath}`);
}

createSampleExcel();
