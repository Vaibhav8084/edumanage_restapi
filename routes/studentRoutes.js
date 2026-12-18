const express = require('express');
const {
  createStudent,
  getAllStudents,
  getStudentById,
  updateStudent,
  deleteStudent,
  getStudentStats,
} = require('../controllers/studentController');
const {
  validateStudentIdParam,
  createStudentValidation,
  updateStudentValidation,
  listStudentsValidation,
} = require('../middleware/validationMiddleware');

const router = express.Router();

// Statistics route must come before /:id to avoid matching "stats" as an ID
router.get('/stats', getStudentStats);

router.post('/', createStudentValidation, createStudent);
router.get('/', listStudentsValidation, getAllStudents);
router.get('/:id', validateStudentIdParam, getStudentById);
router.put('/:id', validateStudentIdParam, updateStudentValidation, updateStudent);
router.delete('/:id', validateStudentIdParam, deleteStudent);

module.exports = router;
