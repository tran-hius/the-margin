import { ITagProps } from '../interfaces/tag.interface.js';

export class Tag {
  public readonly id: number;
  public readonly name: string;
  public readonly slug: string;
  public readonly createdAt: Date;
  public readonly updatedAt: Date;

  constructor(props: ITagProps) {
    this.id = props.id;
    this.name = props.name;
    this.slug = props.slug;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  public toJSON(): ITagProps {
    return {
      id: this.id,
      name: this.name,
      slug: this.slug,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
