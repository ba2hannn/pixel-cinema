# Contributing to Pixel Cinema

First off, thanks for taking the time to contribute! All contributions are welcome — bug fixes, features, documentation improvements, and more.

## Getting Started

1. **Fork** the repository
2. **Clone** your fork locally:
   ```bash
   git clone https://github.com/YOUR_USERNAME/film-oneri.git
   cd film-oneri
   ```
3. **Set up** the development environment (see [README.md](README.md))

## Development Workflow

1. Create a **feature branch** from `main`:
   ```bash
   git checkout -b feature/your-feature-name
   ```
2. Make your changes and **commit** with clear messages
3. **Push** to your fork:
   ```bash
   git push origin feature/your-feature-name
   ```
4. Open a **Pull Request** against the `main` branch

## Code Style

### Frontend (TypeScript / React)
- Follow the existing component patterns in `src/`
- Use Tailwind CSS utility classes (no custom CSS unless necessary)
- Keep components focused and single-purpose

### Backend (Python / FastAPI)
- Follow PEP 8 conventions
- Use type hints for function signatures
- Keep route handlers thin — business logic goes in separate modules

## Reporting Issues

- Use the [GitHub Issues](https://github.com/ba2hannn/film-oneri/issues) tab
- Include steps to reproduce, expected vs. actual behavior, and screenshots if applicable

## Pull Request Guidelines

- **One feature/fix per PR** — keep it focused
- Add a clear description of what the PR does and why
- Reference any related issues (`Fixes #12`, `Closes #34`)
- Make sure the app builds and runs without errors

## Questions?

Feel free to open an issue with the `question` label, or reach out via GitHub.

Happy coding!
