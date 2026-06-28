document.addEventListener('submit', (event) => {
  const button = event.submitter;
  if (button && button.textContent.trim() === 'Deactivate') {
    const confirmed = window.confirm('Are you sure you want to deactivate this user?');
    if (!confirmed) event.preventDefault();
  }
});
