export const createHandleSubmitPHT = ({
  configData,
  timeLeft,
  formatElapsedTime,
  selectedStudent,
  studentClass,
  studentId,
  setErrorMsg,
  questions,
  answers,
  getQuestionMax,
  setScore,
  setSubmitted,
  setSaving,
  handleSubmitQuizPHT,
  studentInfo,
  maxTotalScore,
  db,
  selectedWeek,
  startTime,
  setStudentResult,
  setSnackbar,
  setOpenAlertDialog,
  setUnansweredQuestions,
  capitalizeName,
  formatTime,
  confetti,
  resultRef,
}) => {
  const handleSubmit = async () => {
    const totalTime =
      Math.max(1, Number(configData?.timeLimit) || 10) * 60;

    const elapsedSeconds = Math.max(0, totalTime - timeLeft);
    const durationStr = formatElapsedTime(elapsedSeconds);

    if (!selectedStudent || !studentClass || !studentId) {
      setErrorMsg(
        "Thiếu thông tin học sinh. Vui lòng kiểm tra họ tên, lớp và mã học sinh!"
      );
      return;
    }

    if (!questions.length) {
      setErrorMsg("Không có câu hỏi để nộp!");
      return;
    }

    setErrorMsg("");

    let totalScore = 0;

    questions.forEach((question) => {
      const answer = answers[question.id];
      const correct = question.correct;

      if (answer === undefined || answer === null) return;

      let isCorrect = false;

      switch (question.type) {
        case "single": {
          const selected = Array.isArray(answer) ? answer[0] : answer;

          isCorrect = Array.isArray(correct)
            ? correct.includes(Number(selected))
            : Number(correct) === Number(selected);

          break;
        }

        case "multiple":
        case "image": {
          const selected = Array.isArray(answer)
            ? answer.map(Number)
            : [Number(answer)];

          const expected = Array.isArray(correct)
            ? correct.map(Number)
            : [Number(correct)];

          isCorrect =
            selected.length === expected.length &&
            selected.every((value) => expected.includes(value));

          break;
        }

        case "matching": {
          isCorrect =
            Array.isArray(answer) &&
            Array.isArray(correct) &&
            answer.length === correct.length &&
            answer.every(
              (value, index) => Number(value) === Number(correct[index])
            );

          break;
        }

        case "truefalse": {
          isCorrect =
            Array.isArray(answer) &&
            Array.isArray(correct) &&
            answer.length === correct.length &&
            answer.every((value, index) => {
              const originalIndex =
                question.initialOrder?.[index] ?? index;

              return value === correct[originalIndex];
            });

          break;
        }

        case "sort": {
          isCorrect =
            Array.isArray(answer) &&
            Array.isArray(question.options) &&
            Array.isArray(question.correctTexts) &&
            answer.length === question.correctTexts.length &&
            answer.every(
              (optionIndex, index) =>
                question.options[optionIndex] === question.correctTexts[index]
            );

          break;
        }

        case "fillblank": {
          const correctAnswers = Array.isArray(question.options)
            ? question.options
            : [];

          isCorrect =
            Array.isArray(answer) &&
            answer.length === correctAnswers.length &&
            correctAnswers.every((item, index) => {
              const correctText =
                typeof item === "object" ? item?.text : item;

              return (
                String(answer[index] ?? "").trim().toLowerCase() ===
                String(correctText ?? "").trim().toLowerCase()
              );
            });

          break;
        }

        default:
          break;
      }

      if (isCorrect) {
        totalScore += getQuestionMax(question);
      }
    });

    setScore(totalScore);
    setSubmitted(true);
    setSaving(true);

    handleSubmitQuizPHT({
      studentName: selectedStudent,
      studentClass,
      studentId,
      studentInfo,
      totalScore,
      maxTotalScore,

      questions,
      answers,

      db,
      config: configData,
      configData,
      selectedWeek,
      startTime,
      durationStr,

      setStudentResult,
      setSnackbar,
      setSaving,
      setSubmitted,
      setOpenAlertDialog,
      setUnansweredQuestions,

      getQuestionMax,
      capitalizeName,
      formatTime,

      setOpenResultDialog: () => {},
    }).catch((error) => {
      console.error("Lỗi lưu phiếu học tập:", error);
    });

    if (totalScore === maxTotalScore) {
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 },
      });
    }

    setTimeout(() => {
      resultRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 100);
  };

  return handleSubmit;
};