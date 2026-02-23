import Header from "../components/Header";
import Specialities from "../components/Specialities";
import TopDentists from "../components/TopDentists";
import Banner from "../components/Banner";

const Home = () => {
  return (
    <>
      <Header />
      <main>
        <Specialities />
        <TopDentists />
        <Banner />
      </main>
    </>
  );
};

export default Home;
