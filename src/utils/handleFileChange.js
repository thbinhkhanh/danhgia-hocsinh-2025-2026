import { collection, getDocs } from "firebase/firestore";

export const createHandleFileChange = ({
  selectedClass,
  setUploading,
  setUploadProgress,
  uploadStudents,
  db,
  namHocKey,
  normalizeClassKey,
  setStudents,
  setStudentData,
}) => {
  const handleFileChange = async (e) => {
    const files = Array.from(e.target.files || []);

    if (!files.length) return;

    if (!selectedClass) {
      e.target.value = null;
      return;
    }

    setUploading(true);
    setUploadProgress(0);

    try {
      // ===================================================
      // IMPORT NHIỀU FILE
      // ===================================================
      for (let i = 0; i < files.length; i++) {
        const file = files[i];

        await uploadStudents({
          file,
          db,
          selectedClass,
          namHocKey,

          onProgress: (p) => {
            const global = Math.round(
              ((i + p / 100) / files.length) * 100
            );

            setUploadProgress(global);
          },
        });
      }

      // ===================================================
      // RELOAD ĐÚNG NGUỒN DỮ LIỆU HỌC SINH
      // DATA_{namHocKey}/{classKey}/HOCSINH
      // ===================================================
      const classKey = normalizeClassKey(selectedClass);

      const classRef = collection(
        db,
        `DATA_${namHocKey}`,
        classKey,
        "HOCSINH"
      );

      const snapshot = await getDocs(classRef);

      const studentList = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();

        return {
          ...data,
          maDinhDanh: docSnap.id,
          hoVaTen: data.hoVaTen || "",
          ghiChu: data.ghiChu || "",
          lop: data.lop || selectedClass,
        };
      });

      // ===================================================
      // SẮP XẾP TÊN TỪ PHẢI SANG TRÁI
      // ===================================================
      studentList.sort((a, b) => {
        const partsA = String(a.hoVaTen || "")
          .replace(/\\/g, " ")
          .trim()
          .split(/\s+/);

        const partsB = String(b.hoVaTen || "")
          .replace(/\\/g, " ")
          .trim()
          .split(/\s+/);

        const len = Math.max(partsA.length, partsB.length);

        for (let j = 1; j <= len; j++) {
          const wordA = partsA[partsA.length - j] || "";
          const wordB = partsB[partsB.length - j] || "";

          const cmp = wordA.localeCompare(wordB, "vi", {
            sensitivity: "base",
          });

          if (cmp !== 0) return cmp;
        }

        return 0;
      });

      // ===================================================
      // ĐÁNH SỐ THỨ TỰ
      // ===================================================
      const sortedList = studentList.map((student, index) => ({
        ...student,
        stt: index + 1,
      }));

      // ===================================================
      // CẬP NHẬT STATE VÀ CACHE
      // ===================================================
      setStudents(sortedList);

      setStudentData((prev) => ({
        ...prev,
        [selectedClass]: sortedList,
      }));

      setUploadProgress(100);
    } catch (err) {
      console.error("❌ Lỗi import danh sách học sinh:", err);
    } finally {
      setTimeout(() => {
        setUploading(false);
        setUploadProgress(0);
      }, 500);

      e.target.value = null;
    }
  };

  return handleFileChange;
};