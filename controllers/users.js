let userModel = require("../schemas/users");
let bcrypt = require('bcrypt');
let roleModel = require("../schemas/roles");
const ExcelJS = require('exceljs');
const { generateRandomPassword } = require('../utils/passwordGenerator');
const { sendPasswordMail } = require('../utils/mailHandler');

module.exports = {
    CreateAnUser: async function (username, password, email, role,session,
        fullName, avatarUrl, status, loginCount
    ) {
        let newUser = new userModel({
            username: username,
            password: password,
            email: email,
            fullName: fullName,
            avatarUrl: avatarUrl,
            status: status,
            role: role,
            loginCount: loginCount
        })
        await newUser.save({session});
        return newUser;
    },
    FindUserByUsername: async function (username) {
        return await userModel.findOne({
            isDeleted: false,
            username: username
        })
    }, FindUserByEmail: async function (email) {
        return await userModel.findOne({
            isDeleted: false,
            email: email
        })
    },
    FindUserByToken: async function (token) {
        let result =  await userModel.findOne({
            isDeleted: false,
            forgotPasswordToken: token
        })
        if(result.forgotPasswordTokenExp>Date.now()){
            return result;
        }
        return false
    },
    CompareLogin: async function (user, password) {
        if (bcrypt.compareSync(password, user.password)) {
            user.loginCount = 0;
            await user.save()
            return user;
        }
        user.loginCount++;
        if (user.loginCount == 3) {
            user.lockTime = new Date(Date.now() + 24 * 60 * 60 * 1000);
            user.loginCount = 0;
        }
        await user.save()
        return false;
    },
    GetUserById: async function (id) {
        try {
            let user = await userModel.findOne({
                _id: id,
                isDeleted: false
            }).populate('role')
            return user;
        } catch (error) {
            return false;
        }
    },
    ImportUsers: async function (filePath) {
        try {
            const workbook = new ExcelJS.Workbook();
            await workbook.xlsx.readFile(filePath);
            const worksheet = workbook.getWorksheet(1);
            
            // Get 'user' role
            let userRole = await roleModel.findOne({ name: 'user' });
            if (!userRole) {
                userRole = new roleModel({ name: 'user', description: 'Default user role' });
                await userRole.save();
            }

            const users = [];
            worksheet.eachRow((row, rowNumber) => {
                if (rowNumber > 1) { // Skip header
                    let usernameVal = row.getCell(1).value;
                    let emailVal = row.getCell(2).value;

                    // Handle formula cells: ExcelJS returns { formula, result } for formula-based cells
                    if (usernameVal && typeof usernameVal === 'object' && usernameVal.result !== undefined) {
                        usernameVal = usernameVal.result;
                    }
                    if (emailVal && typeof emailVal === 'object' && emailVal.result !== undefined) {
                        emailVal = emailVal.result;
                    }

                    const username = usernameVal ? String(usernameVal).trim() : null;
                    const email = emailVal ? String(emailVal).trim() : null;

                    if (username && email) {
                        users.push({ username, email });
                    }
                }
            });

            const results = [];
            for (const userData of users) {
                const password = generateRandomPassword();
                
                // Check if user already exists
                let existingUser = await userModel.findOne({ 
                   $or: [{ username: userData.username }, { email: userData.email }] 
                });

                if (!existingUser) {
                    const newUser = new userModel({
                        username: userData.username,
                        email: userData.email,
                        password: password, // Schema will hash it in pre-save
                        role: userRole._id,
                        status: true
                    });
                    await newUser.save();
                    
                    // Send email
                    try {
                        await sendPasswordMail(userData.email, password);
                        results.push({ username: userData.username, status: 'Success', emailSent: true });
                    } catch (mailError) {
                        console.error(`Failed to send email to ${userData.email}:`, mailError);
                        results.push({ username: userData.username, status: 'Success', emailSent: false, error: 'Email failed' });
                    }
                } else {
                    results.push({ username: userData.username, status: 'Skipped', error: 'User already exists' });
                }
            }
            return results;
        } catch (error) {
            console.error('Import error:', error);
            throw error;
        }
    }
}