The workflow for this RAG retrievael is:

1. **AI explores** representative pages and the table of contents to understand the website’s structure.
2. **AI builds a script** that systematically discovers and downloads the intended pages.
3. **We validate the collection** for missing pages, duplicates, and extraction problems.
4. **The ingestion pipeline chunks and embeds** the collected text.
5. **When someone asks a question, retrieval searches those indexed chunks**—without navigating the website again.
