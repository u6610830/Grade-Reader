import { useState } from "react";
import axios from "axios";
import "./App.css";

function App() {
  const [file, setFile] = useState(null);
  const [grades, setGrades] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const extractGrades = async () => {
    if (!file) {
      setMessage("Please select a transcript image.");
      return;
    }

    const formData = new FormData();
    formData.append("image", file);

    try {
      setLoading(true);
      setMessage("Loading...");
      setGrades([]);

      const response = await axios.post(
        "http://localhost:3001/extract",
        formData
      );

      console.log(response.data);

      setGrades(response.data.courses);

      setMessage("Completed.");

      setTimeout(() => {
        setMessage("");
      }, 3000);

    } catch (error) {
      console.error("Full error:", error);
      console.error("Backend response:", error.response?.data);

      setMessage(
        error.response?.data?.error || "Error, Please try again."
      );

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <h1>
        <span style={{ color: "#F7C948" }}>Bobby </span>
        Advisor
        <br />
        Grade Reader
      </h1>

      <p>Upload Your AU Spark Grade lists.</p>

      <input
        type="file"
        accept="image/*"
        onChange={(e) => {
          setFile(e.target.files[0]);
          setMessage("");
          setGrades([]);
        }}
      />

      {file && (
        <p>
          <strong>Selected File:</strong> {file.name}
        </p>
      )}

      <button onClick={extractGrades} disabled={loading}>
        {loading ? "Please wait..." : "Start"}
      </button>

      {message && <p>{message}</p>}

      {grades.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Course</th>
              <th>Grade</th>
            </tr>
          </thead>

          <tbody>
            {grades.map((item, index) => (
              <tr key={index}>
                <td>
                  {item.Semester} {item.course_code}{" "}
                  {item.course_name} ({item.credits} Credits)
                </td>
                <td>{item.grade}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default App;