
import React, { createContext, useState, useEffect } from "react";

export const StudentContext = createContext();

export const StudentProvider = ({ children }) => {
  // Cấu trúc:
  // {
  //   "2026_2027": {
  //     "4_1": [students]
  //   }
  // }

  const [studentData, setStudentData] = useState(() => {
    try {
      const stored = localStorage.getItem("studentData");
      if (!stored) return {};

      const parsed = JSON.parse(stored);

      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (err) {
      console.error("Lỗi đọc studentData:", err);
      return {};
    }
  });

  const [classData, setClassData] = useState(() => {
    try {
      const stored = localStorage.getItem("classData");
      return stored ? JSON.parse(stored) : [];
    } catch (err) {
      console.error("Lỗi đọc classData:", err);
      return [];
    }
  });

  // Lưu cache học sinh
  useEffect(() => {
    localStorage.setItem("studentData", JSON.stringify(studentData));
  }, [studentData]);

  // Lưu danh sách lớp
  useEffect(() => {
    localStorage.setItem("classData", JSON.stringify(classData));
  }, [classData]);

  // Lấy danh sách học sinh theo năm học và lớp
  const getStudentsForClass = (namHocKey, classKey) => {
    return studentData?.[namHocKey]?.[classKey] || null;
  };

  // Cập nhật danh sách học sinh theo năm học và lớp
  const setStudentsForClass = (namHocKey, classKey, students) => {
    setStudentData((prev) => ({
      ...prev,
      [namHocKey]: {
        ...(prev[namHocKey] || {}),
        [classKey]: students,
      },
    }));
  };

  return (
    <StudentContext.Provider
      value={{
        studentData,
        setStudentData,
        classData,
        setClassData,
        getStudentsForClass,
        setStudentsForClass,
      }}
    >
      {children}
    </StudentContext.Provider>
  );
};
