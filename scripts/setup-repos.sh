#!/bin/bash

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${YELLOW}🚀 Setting up Git remotes for GitHub and GitLab...${NC}"

# Initialize GitHub repository
echo -e "\n${GREEN}1. Creating GitHub repository...${NC}"
# Note: This requires GitHub CLI (gh) to be installed and authenticated
gh repo create mcp-govdocs-web --public --source=. --remote=origin --push

# Add GitLab as a second remote
echo -e "\n${GREEN}2. Adding GitLab as a remote...${NC}"
git remote add gitlab git@gitlab.com:your-username/mcp-govdocs-web.git

# Push to both remotes
echo -e "\n${GREEN}3. Pushing to GitHub and GitLab...${NC}"
git push -u origin master
git push -u gitlab master

echo -e "\n${GREEN}✅ Successfully set up repositories on both GitHub and GitLab!${NC}"
echo -e "${GREEN}GitHub: https://github.com/your-username/mcp-govdocs-web${NC}"
echo -e "${GREEN}GitLab: https://gitlab.com/your-username/mcp-govdocs-web${NC}"
