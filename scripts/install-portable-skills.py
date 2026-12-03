"""Install the bundled user skills without overwriting existing skills."""

from pathlib import Path
import argparse
import shutil


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--destination", type=Path, default=Path.home() / ".codex" / "skills")
    args = parser.parse_args()
    project = Path(__file__).resolve().parent.parent
    source = project / "portable-skills" / "user-skills"
    destination = args.destination.expanduser()
    if not source.is_dir():
        raise SystemExit(f"Skill directory not found: {source}")
    destination.mkdir(parents=True, exist_ok=True)
    installed = 0
    skipped = 0
    for skill in sorted(source.iterdir()):
        if not skill.is_dir() or not (skill / "SKILL.md").is_file():
            continue
        target = destination / skill.name
        if target.exists():
            print(f"Already exists, left unchanged: {skill.name}")
            skipped += 1
            continue
        shutil.copytree(skill, target)
        print(f"Installed: {skill.name}")
        installed += 1
    print(f"Installed: {installed}; already present: {skipped}")
    print("Restart Codex so it can discover the installed skills")


if __name__ == "__main__":
    main()
