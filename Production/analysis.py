import pandas as pd
import json
import re

def clean_discord_data(df):

    # Make sure messages are strings
    df["text"] = df["text"].fillna("").astype(str)

    # Remove URLs
    df["text"] = df["text"].str.replace(
        r"https?://\S+|www\.\S+",
        "",
        regex=True
    )

    # Clean up whitespace
    df["text"] = (
        df["text"]
        .str.replace(r"\s+", " ", regex=True)
        .str.strip()
    )

    # Remove unwanted authors
    authors_to_remove = {"Avrae#6944"}

    df = df[~df["author_tag"].isin(authors_to_remove)]

    # Remove messages with no words
    df = df[df["text"].str.contains(r"[A-Za-z]", na=False)]

    # Sort chronologically
    df["dt"] = pd.to_datetime(df["dt"])
    df = df.sort_values("dt")

    # Reset index
    df = df.reset_index(drop=True)

    return df

with open("messages.json") as f:
    messages = json.load(f)

df = pd.DataFrame(messages)
df = clean_discord_data(df)

author_mapping = {
    "P4R5IV41#4381": "Kharis",
    "WisdomsChild#7984": "Reyna",
    "l2flee#1549" : "Uru",
    "Rabbit's Burrow#6531": "Gale",
    "shadow914#9114": "Nheela",
    "Rurik Dankil#2189" : "Rurik",
    "overlyactivetomato#0515": "DM"
}
df["author_tag"] = df["author_tag"].replace(author_mapping)

print(df.columns)
print(df.head())

output = []
current_channel = None

for index, row in df.iterrows():
    channel = row["source_channel"]
    if channel != current_channel:
        output.append(f"\n\n--- Channel: {channel} ---\n")
        current_channel = channel

    timestamp = row["dt"].strftime("%Y-%m-%d %H:%M:%S") if pd.notnull(row["dt"]) else "Unknown time"
    author = row["author_tag"] if row["author_tag"] else "Unknown author"
    message = row["text"] if row["text"] else "No content"
    output.append(f"[{timestamp}] {author}: {message}")
    output.append("")

with open("chatlog.txt", "w", encoding="utf-8") as f:
    f.write("\n".join(output))

