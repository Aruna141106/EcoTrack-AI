export const requestNotificationPermission = async () => {
  // Check if browser supports notifications
  if (!("Notification" in window)) {
    alert("Notifications not supported in this browser");
    return false;
  }

  // Ask user permission (Allow / Block popup)
  const permission = await Notification.requestPermission();

  // Return true if user allowed
  return permission === "granted";
};