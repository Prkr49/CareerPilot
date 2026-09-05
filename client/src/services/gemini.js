import API from "../utils/api";

export async function askGemini(prompt) {
  try {
    const result = await API.post("/gemini/ask", { prompt });
    return result.data.response;
  } catch (error) {
    console.error(error);
    return "Sorry, I couldn't generate a response.";
  }
}
