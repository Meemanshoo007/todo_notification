import express from "express";
import fetch from "node-fetch";
import { google } from "googleapis";
import cors from "cors";
import 'dotenv/config';
const app = express();
app.use(express.json());
app.use(cors());

async function getAccessToken(private_key,client_email) {
 
    
  const jwtClient = new google.auth.JWT({
    key: private_key,
    email: client_email,
    scopes: ["https://www.googleapis.com/auth/firebase.messaging"],
  });

  try {
    const tokens = await jwtClient.authorize();
    return tokens.access_token;
  } catch (error) {
    // console.error("Error generating access token:", error.message);
    throw error;
  }
}

// Endpoint to send notification
app.post("/send-notification", async (req, res) => {
  try {
    const { fcmToken, title, body, screen } = req.body;


     const {
      FIREBASE_PROJECT_ID,
      FIREBASE_CLIENT_EMAIL,
      FIREBASE_PRIVATE_KEY,
    } = process.env;

    


    if (!fcmToken || !title || !body) {
      return res
        .status(400)
        .json({ error: "Missing fcmToken, title, or body in request." });
    }
 const fixedPrivateKey = FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n');
    const accessToken = await getAccessToken(fixedPrivateKey,FIREBASE_CLIENT_EMAIL);

    const response = await fetch(
      `https://fcm.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/messages:send`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: {
            token: fcmToken,
            notification: { title, body },
            data: { screen: screen || "default" }, // Ensure 'screen' is always a string
          },
        }),
      }
    );

    const data = await response.json();

    // Check for explicit FCM errors in the response body
    if (response.status !== 200) {
      console.error("FCM API Error:", data);
      return res
        .status(response.status)
        .json({ error: "FCM API Error", details: data });
    }

    res.json(data);
  } catch (err) {
    console.error("Server-side Error:", err);
    res
      .status(500)
      .json({ error: "Failed to send notification", details: err.message });
  }
});

const PORT = 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
