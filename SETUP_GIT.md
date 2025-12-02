# Git Configuration Required

Before committing, you need to configure Git with your name and email.

## Quick Setup:

Run these commands in your terminal (replace with your actual information):

```bash
git config --global user.name "Your Name"
git config --global user.email "your.email@example.com"
```

Or if you only want to set it for this repository:

```bash
git config user.name "Your Name"
git config user.email "your.email@example.com"
```

## After Setting Up:

Then run the commit command:

```bash
git commit -m "Initial commit: MERN E-commerce Store"
```

## Then Push to GitHub:

1. Create a repository on GitHub (see GITHUB_SETUP.md for detailed instructions)
2. Connect and push:

```bash
git remote add origin https://github.com/YOUR_USERNAME/REPO_NAME.git
git branch -M main
git push -u origin main
```

