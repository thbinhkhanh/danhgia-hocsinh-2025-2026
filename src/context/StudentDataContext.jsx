// 📁 src/context/StudentDataContext.jsx
import React, {
  createContext,
  useState,
  useEffect,
} from "react";

export const StudentDataContext = createContext();

export const StudentDataProvider = ({ children }) => {
  // =====================================================
  // ĐỌC CACHE TỪ LOCAL STORAGE
  // =====================================================

  const readStorage = (key, fallback) => {
    try {
      const stored = localStorage.getItem(key);
      return stored ? JSON.parse(stored) : fallback;
    } catch (error) {
      console.error(`Lỗi đọc ${key} từ localStorage:`, error);
      return fallback;
    }
  };

  // =====================================================
  // CACHE DỮ LIỆU HỌC SINH
  // Cấu trúc: { [termDoc]: { [classKey]: [students] } }
  // =====================================================

  const [studentData, setStudentData] = useState(() =>
    readStorage("studentData", {})
  );

  // =====================================================
  // CACHE DANH SÁCH LỚP
  // =====================================================

  const [classData, setClassData] = useState(() =>
    readStorage("classData", [])
  );

  // =====================================================
  // CACHE THỐNG KÊ TOÀN TRƯỜNG
  //
  // Cấu trúc:
  // {
  //   "2026_2027_TinHoc_GKI": [...rows],
  //   "2026_2027_CongNghe_GKI": [...rows],
  //   "2026_2027_TinHoc_CKI": [...rows]
  // }
  // =====================================================

  const [thongKeData, setThongKeData] = useState(() =>
    readStorage("thongKeData", {})
  );

  // =====================================================
  // LƯU CACHE VÀO LOCAL STORAGE
  // =====================================================

  useEffect(() => {
    localStorage.setItem(
      "studentData",
      JSON.stringify(studentData)
    );
  }, [studentData]);

  useEffect(() => {
    localStorage.setItem(
      "classData",
      JSON.stringify(classData)
    );
  }, [classData]);

  useEffect(() => {
    localStorage.setItem(
      "thongKeData",
      JSON.stringify(thongKeData)
    );
  }, [thongKeData]);

  // =====================================================
  // LẤY DỮ LIỆU HỌC SINH THEO LỚP VÀ HỌC KỲ
  // =====================================================

  const getStudentsForClass = (termDoc, classKey) => {
    return studentData?.[termDoc]?.[classKey] || null;
  };

  // =====================================================
  // CẬP NHẬT DỮ LIỆU HỌC SINH
  // =====================================================

  const setStudentsForClass = (
    termDoc,
    classKey,
    students
  ) => {
    setStudentData((prev) => ({
      ...prev,
      [termDoc]: {
        ...prev[termDoc],
        [classKey]: students,
      },
    }));
  };

  // =====================================================
  // LẤY CACHE THỐNG KÊ
  // =====================================================

  const getThongKeForKey = (key) => {
    return thongKeData?.[key] ?? null;
  };

  // =====================================================
  // LƯU / CẬP NHẬT CACHE THỐNG KÊ
  // =====================================================

  const setThongKeForKey = (key, rows) => {
    setThongKeData((prev) => ({
      ...prev,
      [key]: rows,
    }));
  };

  return (
    <StudentDataContext.Provider
      value={{
        // Dữ liệu học sinh
        studentData,
        setStudentData,
        getStudentsForClass,
        setStudentsForClass,

        // Danh sách lớp
        classData,
        setClassData,

        // Dữ liệu thống kê
        thongKeData,
        setThongKeData,
        getThongKeForKey,
        setThongKeForKey,
      }}
    >
      {children}
    </StudentDataContext.Provider>
  );
};