const Student = require("../models/Student");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");


// REGISTER STUDENT
exports.registerStudent = async (req, res) => {

    try {

        const { name, email, password } = req.body;

        // check existing student
        const existingStudent = await Student.findOne({ email });

        if (existingStudent) {
            return res.status(400).json({
                message: "Student already exists",
            });
        }

        // hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // create student
        const student = await Student.create({
            name,
            email,
            password: hashedPassword,
        });

        res.status(201).json({
            message: "Student registered successfully",
            student,
        });

    } catch (error) {

        res.status(500).json({
            error: error.message,
        });

    }
};


// LOGIN STUDENT
exports.loginStudent = async (req, res) => {

    try {

        const { email, password } = req.body;

        // check student
        const student = await Student.findOne({ email });

        if (!student) {
            return res.status(404).json({
                message: "Student not found",
            });
        }

        // compare password
        const isMatch = await bcrypt.compare(password, student.password);

        if (!isMatch) {
            return res.status(400).json({
                message: "Invalid credentials",
            });
        }

        // generate token
        const token = jwt.sign(
            { id: student._id },
            "secretkey",
            { expiresIn: "1d" }
        );

        res.status(200).json({
            message: "Login successful",
            token,
            student,
        });

    } catch (error) {

        res.status(500).json({
            error: error.message,
        });

    }
};