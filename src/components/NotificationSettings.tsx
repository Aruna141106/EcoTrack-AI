import { useState, useEffect } from "react";
import {
  requestNotificationPermission,
  sendNotification,
} from "../utils/notifications";

export default function NotificationSettings() {
  const [enabled, setEnabled] = useState(false);

  // Load saved setting when page opens
  useEffect(() => {
    const saved = localStorage.getItem("notificationsEnabled");
    if (saved === "true") {
      setEnabled(true);
    }
  }, []);

  // Toggle ON/OFF
  const toggleNotifications = async () => {
    // If turning ON
    if (!enabled) {
      const granted = await requestNotificationPermission();

      if (granted) {
        setEnabled(true);
        localStorage.setItem("notificationsEnabled", "true");

        // test notification
        sendNotification(
          "EcoTrack Enabled 🌱",
          "You will now receive alerts!"
        );
      }
    }

    // If turning OFF
    else {
      setEnabled(false);
      localStorage.setItem("notificationsEnabled", "false");
    }
  };

  return (
    <div style={{ padding: "20px", border: "1px solid gray" }}>
      <h2>Notification Settings 🔔</h2>

      <button
        onClick={toggleNotifications}
        style={{
          padding: "10px 20px",
          backgroundColor: enabled ? "green" : "gray",
          color: "white",
          border: "none",
          cursor: "pointer",
        }}
      >
        {enabled ? "ON" : "OFF"}
      </button>

      <p>
        {enabled
          ? "You will receive alerts"
          : "Notifications are disabled"}
      </p>
    </div>
  );
}