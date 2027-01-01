
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
} from "react";

import {
  doc,
  getDoc,
  setDoc,
  onSnapshot,
} from "firebase/firestore";

import { db } from "../firebase";
import { ConfigContext } from "./ConfigContext";

const SelectedClassContext = createContext();

export const SelectedClassProvider = ({ children }) => {
  const { config } = useContext(ConfigContext);

  const namHoc = config?.namHoc || "2026-2027";
  const namHocKey = namHoc.replace(/-/g, "_");

  const classesKey = `classes_${namHocKey}`;
  const selectedKey = `selectedClass_${namHocKey}`;

  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClassState] = useState("");

  // Đánh dấu người dùng đã chủ động chọn lớp
  const userSelectedRef = useRef(false);

  // =====================================================
  // LẮNG NGHE DANH SÁCH LỚP TỪ FIRESTORE
  // =====================================================
  useEffect(() => {
    if (!namHocKey) return;

    const classesRef = doc(
      db,
      "DANHSACH_LOP",
      namHocKey
    );

    const unsubscribe = onSnapshot(
      classesRef,
      (snap) => {
        if (!snap.exists()) {
          setClasses([]);
          return;
        }

        const list = [...(snap.data().list || [])].sort();

        setClasses(list);

        localStorage.setItem(
          classesKey,
          JSON.stringify(list)
        );

        // Chỉ đổi lớp nếu lớp hiện tại không còn trong danh sách
        if (
          selectedClass &&
          !list.includes(selectedClass)
        ) {
          const nextClass =
            list[0] || "";

          setSelectedClassState(nextClass);

          localStorage.setItem(
            selectedKey,
            nextClass
          );
        }
      },
      (error) => {
        console.error(
          "❌ Lỗi lắng nghe danh sách lớp:",
          error
        );
      }
    );

    return () => unsubscribe();
  }, [namHocKey]);

  // =====================================================
  // LẮNG NGHE LỚP ĐƯỢC QUANTRI CẤU HÌNH
  // Chỉ sử dụng làm lớp mặc định khi chưa có lựa chọn riêng
  // =====================================================
  useEffect(() => {
    const configRef = doc(db, "CONFIG", "config");

    const unsubscribe = onSnapshot(
      configRef,
      (snap) => {
        if (!snap.exists()) return;

        // Không ghi đè nếu người dùng đã chủ động chọn lớp
        if (userSelectedRef.current) return;

        // Nếu đã có lớp lưu trong localStorage thì ưu tiên lớp đó
        const savedClass =
          localStorage.getItem(selectedKey);

        if (savedClass) return;

        const data = snap.data();
        const lop = String(data.lop || "").trim();

        if (!lop) return;

        setSelectedClassState(lop);

        localStorage.setItem(
          selectedKey,
          lop
        );
      },
      (error) => {
        console.error(
          "❌ Lỗi lắng nghe lớp từ CONFIG:",
          error
        );
      }
    );

    return () => unsubscribe();
  }, [selectedKey]);

  // =====================================================
  // KHỞI TẠO LỚP BAN ĐẦU
  // =====================================================
  useEffect(() => {
    let cancelled = false;

    const initialize = async () => {
      try {
        const cached = localStorage.getItem(classesKey);

        let list = [];

        if (cached) {
          const parsed = JSON.parse(cached);

          if (Array.isArray(parsed)) {
            list = parsed;
          }
        }

        if (list.length === 0) {
          const ref = doc(
            db,
            "DANHSACH_LOP",
            namHocKey
          );

          const snap = await getDoc(ref);

          if (snap.exists()) {
            list = [...(snap.data().list || [])].sort();

            if (!cancelled) {
              setClasses(list);

              localStorage.setItem(
                classesKey,
                JSON.stringify(list)
              );
            }
          }
        }

        if (list.length > 0) {
          // Đọc lớp đã lưu trước
          const savedClass =
            localStorage.getItem(selectedKey);

          // Chỉ đọc CONFIG khi chưa có lớp được lưu
          let configLop = "";

          if (!savedClass) {
            const configRef = doc(
              db,
              "CONFIG",
              "config"
            );

            const configSnap = await getDoc(configRef);

            configLop = configSnap.exists()
              ? String(
                  configSnap.data().lop || ""
                ).trim()
              : "";
          }

          // Không ghi đè lựa chọn mới của người dùng
          if (
            cancelled ||
            userSelectedRef.current
          ) {
            return;
          }

          const nextClass =
            savedClass && list.includes(savedClass)
              ? savedClass
              : configLop && list.includes(configLop)
                ? configLop
                : list[0];

          setSelectedClassState(nextClass);

          localStorage.setItem(
            selectedKey,
            nextClass
          );
        }
      } catch (error) {
        console.error(
          "❌ Lỗi khởi tạo lớp:",
          error
        );
      }
    };

    initialize();

    return () => {
      cancelled = true;
    };
  }, [namHocKey]);

  // =====================================================
  // CHỌN LỚP
  // Context + localStorage + CONFIG
  // =====================================================
  const setSelectedClass = async (value) => {
    if (!value) return;

    // Đánh dấu lựa chọn chủ động trước khi cập nhật
    userSelectedRef.current = true;

    // Cập nhật giao diện ngay lập tức
    setSelectedClassState(value);

    localStorage.setItem(
      selectedKey,
      value
    );

    try {
      await setDoc(
        doc(db, "CONFIG", "config"),
        {
          lop: value,
        },
        { merge: true }
      );
    } catch (error) {
      console.error(
        "❌ Lỗi lưu lớp đang chọn:",
        error
      );
    }
  };

  // =====================================================
  // CẬP NHẬT DANH SÁCH LỚP
  // =====================================================
  const updateClasses = async (newList) => {
    const updated = [...newList].sort();

    setClasses(updated);

    localStorage.setItem(
      classesKey,
      JSON.stringify(updated)
    );

    try {
      await setDoc(
        doc(db, "DANHSACH_LOP", namHocKey),
        {
          list: updated,
        },
        { merge: true }
      );
    } catch (error) {
      console.error(
        "❌ Lỗi cập nhật danh sách lớp:",
        error
      );
    }
  };

  // =====================================================
  // THÊM LỚP
  // =====================================================
  const addClass = async (classList) => {
    const newClasses = Array.isArray(classList)
      ? classList
      : [classList];

    const uniqueNew = newClasses.filter(
      (cls) =>
        cls &&
        !classes.includes(cls)
    );

    if (uniqueNew.length === 0) return;

    const updated = [
      ...classes,
      ...uniqueNew,
    ].sort();

    await updateClasses(updated);

    await setSelectedClass(uniqueNew[0]);
  };

  // =====================================================
  // XÓA LỚP
  // =====================================================
  const deleteClass = async (className) => {
    if (!className) return;

    const updated = classes
      .filter((cls) => cls !== className)
      .sort();

    await updateClasses(updated);

    const nextClass = updated[0] || "";

    if (nextClass) {
      await setSelectedClass(nextClass);
    } else {
      userSelectedRef.current = true;
      setSelectedClassState("");
      localStorage.setItem(selectedKey, "");
    }
  };

  return (
    <SelectedClassContext.Provider
      value={{
        classes,
        selectedClass,

        setSelectedClass,
        setClasses,

        updateClasses,
        addClass,
        deleteClass,

        namHoc,
        namHocKey,
      }}
    >
      {children}
    </SelectedClassContext.Provider>
  );
};

export const useSelectedClass = () =>
  useContext(SelectedClassContext);
