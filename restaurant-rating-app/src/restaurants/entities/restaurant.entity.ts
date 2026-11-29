import { Column, Entity, PrimaryGeneratedColumn, Unique } from 'typeorm';

@Entity('restaurants')
@Unique(['name', 'location'])
export class Restaurant {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar' })
  name: string;

  @Column({ type: 'varchar' })
  location: string;

  @Column({ type: 'varchar', nullable: true })
  cuisine: string | null;
}
